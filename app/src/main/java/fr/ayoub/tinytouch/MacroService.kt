package fr.ayoub.tinytouch

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

/**
 * Le coeur de l'appli : un service d'accessibilite qui
 *  - affiche la barre flottante (Rec / Lecture / Stop),
 *  - pendant l'enregistrement, pose un calque transparent sur tout l'ecran qui note
 *    chaque geste puis le "relaie" aussitot a l'appli du dessous,
 *  - pendant la lecture, rejoue les gestes avec dispatchGesture.
 */
class MacroService : AccessibilityService() {

    companion object {
        var instance: MacroService? = null
        var listener: (() -> Unit)? = null
    }

    enum class Mode { IDLE, REC, PLAY }

    var mode = Mode.IDLE
        private set

    private lateinit var wm: WindowManager
    private val h = Handler(Looper.getMainLooper())

    // Barre flottante
    private var bar: LinearLayout? = null
    private lateinit var barParams: WindowManager.LayoutParams
    private lateinit var recBtn: TextView
    private lateinit var playBtn: TextView
    private lateinit var info: TextView

    // Enregistrement
    private var capture: View? = null
    private lateinit var capParams: WindowManager.LayoutParams
    private val capFlags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
        WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
    private val rec = mutableListOf<Stroke>()
    private var recT0 = 0L
    private val passQueue = ArrayDeque<Stroke>()
    private var passBusy = false

    // Lecture
    private var playToken = 0

    val isBarShown: Boolean get() = bar != null

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        showBar()
        notifyUi()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onUnbind(intent: Intent?): Boolean {
        cleanup()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        cleanup()
        super.onDestroy()
    }

    private fun cleanup() {
        stopAll()
        hideBar()
        if (instance === this) instance = null
        notifyUi()
    }

    /** Volume bas = arret d'urgence (comme la touche Pause de TinyTask). */
    override fun onKeyEvent(event: KeyEvent): Boolean {
        if (mode != Mode.IDLE && event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            if (event.action == KeyEvent.ACTION_UP) h.post { stopAll() }
            return true
        }
        return false
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun notifyUi() { listener?.invoke() }
    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()

    // ---------------------------------------------------------------- Barre flottante

    private fun circle(color: Int) = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(color)
    }

    private fun button(label: String, color: Int = Color.WHITE, onClick: () -> Unit): TextView =
        TextView(this).apply {
            text = label
            textSize = 20f
            setTextColor(color)
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(dp(46), dp(46)).apply { setMargins(dp(2), 0, dp(2), 0) }
            setOnClickListener { onClick() }
        }

    @SuppressLint("ClickableViewAccessibility")
    fun showBar() {
        if (bar != null) return
        val ll = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = GradientDrawable().apply {
                cornerRadius = dp(28).toFloat()
                setColor(0xEE16191C.toInt())
                setStroke(dp(1), 0x55FFFFFF)
            }
            setPadding(dp(4), dp(4), dp(8), dp(4))
        }

        val handle = button("⋮⋮", 0x99FFFFFF.toInt()) {}
        handle.textSize = 16f
        recBtn = button("●", 0xFFE8251A.toInt()) { if (mode == Mode.REC) stopAll() else startRec() }
        playBtn = button("▶") { if (mode == Mode.PLAY) stopAll() else play() }
        val stopBtn = button("■") { stopAll() }
        val appBtn = button("☰") {
            startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        val closeBtn = button("✕", 0x99FFFFFF.toInt()) { stopAll(); hideBar() }
        info = TextView(this).apply {
            textSize = 12f
            setTextColor(0xCCFFFFFF.toInt())
            setPadding(dp(4), 0, dp(4), 0)
        }

        listOf(handle, recBtn, playBtn, stopBtn, info, appBtn, closeBtn).forEach { ll.addView(it) }

        barParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(12)
            y = dp(140)
        }

        // Deplacer la barre en glissant la poignee
        var sx = 0f; var sy = 0f; var px = 0; var py = 0
        handle.setOnTouchListener { _, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { sx = e.rawX; sy = e.rawY; px = barParams.x; py = barParams.y }
                MotionEvent.ACTION_MOVE -> {
                    barParams.x = px + (e.rawX - sx).toInt()
                    barParams.y = py + (e.rawY - sy).toInt()
                    bar?.let { try { wm.updateViewLayout(it, barParams) } catch (_: Exception) {} }
                }
            }
            true
        }

        try {
            wm.addView(ll, barParams)
            bar = ll
        } catch (e: Exception) {
            toast("Impossible d'afficher la barre : ${e.message}")
        }
        refreshBar()
        notifyUi()
    }

    fun hideBar() {
        bar?.let { try { wm.removeView(it) } catch (_: Exception) {} }
        bar = null
        notifyUi()
    }

    /** Remet la barre au premier plan (au-dessus du calque d'enregistrement). */
    private fun raiseBar() {
        val b = bar ?: return
        try { wm.removeView(b); wm.addView(b, barParams) } catch (_: Exception) {}
    }

    private fun refreshBar(text: String? = null) {
        if (bar == null) return
        recBtn.background = if (mode == Mode.REC) circle(0xFFE8251A.toInt()) else null
        recBtn.setTextColor(if (mode == Mode.REC) Color.WHITE else 0xFFE8251A.toInt())
        playBtn.background = if (mode == Mode.PLAY) circle(0xFF1F6FEB.toInt()) else null
        info.text = text ?: when (mode) {
            Mode.REC -> "REC ${rec.size}"
            Mode.PLAY -> "▶"
            Mode.IDLE -> Store.current(this)?.name?.take(14) ?: "—"
        }
    }

    // ---------------------------------------------------------------- Enregistrement

    @SuppressLint("ClickableViewAccessibility")
    fun startRec() {
        stopAll()
        rec.clear()
        passQueue.clear()
        passBusy = false
        mode = Mode.REC
        recT0 = SystemClock.uptimeMillis()

        val v = View(this)
        v.background = GradientDrawable().apply {
            setColor(Color.TRANSPARENT)
            setStroke(dp(4), 0xFFE8251A.toInt())
        }
        var cur: MutableList<Pt>? = null
        var downAt = 0L
        v.setOnTouchListener { _, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downAt = e.eventTime
                    cur = mutableListOf(Pt(e.rawX, e.rawY, 0))
                }
                MotionEvent.ACTION_MOVE -> {
                    val c = cur
                    if (c != null) {
                        val t = e.eventTime - downAt
                        if (t - c.last().t >= 8) c.add(Pt(e.rawX, e.rawY, t))
                    }
                }
                MotionEvent.ACTION_UP -> {
                    val c = cur
                    if (c != null) {
                        c.add(Pt(e.rawX, e.rawY, maxOf(1L, e.eventTime - downAt)))
                        cur = null
                        val s = Stroke(downAt - recT0, c.toList())
                        rec.add(s)
                        refreshBar()
                        passQueue.addLast(s)
                        pumpPassThrough()
                    }
                }
                MotionEvent.ACTION_CANCEL -> cur = null
            }
            true
        }

        capParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            capFlags,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        try {
            wm.addView(v, capParams)
            capture = v
        } catch (e: Exception) {
            mode = Mode.IDLE
            toast("Impossible d'enregistrer : ${e.message}")
            return
        }
        raiseBar()
        refreshBar()
        notifyUi()
        toast("Enregistrement… utilise ton tel normalement, puis ■")
    }

    private fun setCaptureTouchable(on: Boolean) {
        val v = capture ?: return
        capParams.flags = if (on) capFlags else capFlags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        try { wm.updateViewLayout(v, capParams) } catch (_: Exception) {}
    }

    /** Relaie a l'appli du dessous le geste qu'on vient d'enregistrer. */
    private fun pumpPassThrough() {
        if (passBusy || mode != Mode.REC) return
        val s = passQueue.removeFirstOrNull() ?: return
        passBusy = true
        setCaptureTouchable(false)
        h.postDelayed({
            val done = {
                h.postDelayed({
                    passBusy = false
                    if (mode == Mode.REC) {
                        setCaptureTouchable(true)
                        pumpPassThrough()
                    }
                }, 30)
            }
            val ok = dispatchGesture(gesture(s, 1f), object : AccessibilityService.GestureResultCallback() {
                override fun onCompleted(g: GestureDescription?) { done() }
                override fun onCancelled(g: GestureDescription?) { done() }
            }, h)
            if (!ok) done()
        }, 40)
    }

    private fun finishRec() {
        capture?.let { try { wm.removeView(it) } catch (_: Exception) {} }
        capture = null
        passQueue.clear()
        passBusy = false
        if (rec.isEmpty()) return
        val offset = rec.first().start
        val strokes = rec.map { Stroke(it.start - offset, it.pts) }
        val list = Store.load(this)
        val m = Macro("Macro ${list.size + 1}", strokes)
        list.add(m)
        Store.save(this, list)
        Store.setSelected(this, list.size - 1)
        toast("« ${m.name} » enregistrée (${strokes.size} gestes)")
    }

    // ---------------------------------------------------------------- Lecture

    private fun gesture(s: Stroke, speed: Float): GestureDescription {
        val p = Path()
        val first = s.pts.first()
        p.moveTo(maxOf(0f, first.x), maxOf(0f, first.y))
        for (pt in s.pts.drop(1)) p.lineTo(maxOf(0f, pt.x), maxOf(0f, pt.y))
        val d = (s.dur / speed).toLong().coerceIn(1L, GestureDescription.getMaxGestureDuration())
        return GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(p, 0, d))
            .build()
    }

    fun play() {
        val m = Store.current(this)
        if (m == null || m.strokes.isEmpty()) {
            toast("Aucune macro : enregistre d'abord avec ●")
            return
        }
        stopAll()
        mode = Mode.PLAY
        val token = ++playToken
        val speed = Store.speed(this).coerceIn(0.1f, 10f)
        val loop = Store.loop(this)
        val reps = Store.repeats(this).coerceAtLeast(1)
        var round = 0
        val strokes = m.strokes

        fun step(i: Int) {
            if (token != playToken) return
            if (i >= strokes.size) {
                round++
                if (loop || round < reps) {
                    refreshBar(if (loop) "▶ ${round + 1}" else "▶ ${round + 1}/$reps")
                    h.postDelayed({ step(0) }, 400)
                } else {
                    stopAll()
                }
                return
            }
            val s = strokes[i]
            val next = {
                if (token == playToken) {
                    val n = strokes.getOrNull(i + 1)
                    val wait = if (n == null) 0L else ((n.start - (s.start + s.dur)) / speed).toLong().coerceAtLeast(0L)
                    h.postDelayed({ step(i + 1) }, wait)
                }
            }
            val ok = dispatchGesture(gesture(s, speed), object : AccessibilityService.GestureResultCallback() {
                override fun onCompleted(g: GestureDescription?) { next() }
                override fun onCancelled(g: GestureDescription?) { next() }
            }, h)
            if (!ok) {
                toast("Le geste a été refusé par Android")
                stopAll()
            }
        }

        refreshBar(if (loop) "▶ 1" else "▶ 1/$reps")
        notifyUi()
        h.postDelayed({ step(0) }, 300)
    }

    fun stopAll() {
        playToken++
        val wasRec = mode == Mode.REC
        mode = Mode.IDLE
        if (wasRec) finishRec()
        refreshBar()
        notifyUi()
    }
}
