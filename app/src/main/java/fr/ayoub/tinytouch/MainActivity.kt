package fr.ayoub.tinytouch

import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject

class MainActivity : Activity() {

    private val ink = Color.WHITE
    private val mute = 0xFF9AA4AE.toInt()
    private val card = 0xFF22272C.toInt()
    private val blue = 0xFF1F6FEB.toInt()
    private val red = 0xFFE8251A.toInt()

    private lateinit var root: LinearLayout
    private lateinit var status: TextView
    private lateinit var serviceBtn: Button
    private lateinit var barBtn: Button
    private lateinit var restrictHelp: LinearLayout
    private lateinit var list: LinearLayout

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(22), dp(18), dp(40))
        }
        setContentView(ScrollView(this).apply { addView(root) })

        root.addView(text("TinyTouch", 30f, ink, bold = true))
        root.addView(text("Enregistre tes appuis et glissés, puis rejoue-les automatiquement dans n'importe quelle appli.", 15f, mute).apply {
            setPadding(0, dp(4), 0, dp(14))
        })

        // --- Service
        val c1 = cardBox()
        status = text("", 16f, ink, bold = true)
        c1.addView(status)
        serviceBtn = button("Activer TinyTouch", blue) {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            Toast.makeText(this, "Appareils installés / Applis téléchargées → TinyTouch → Activer", Toast.LENGTH_LONG).show()
        }
        c1.addView(serviceBtn)
        barBtn = button("Afficher la barre flottante", blue) {
            MacroService.instance?.showBar()
            moveTaskToBack(true)
        }
        c1.addView(barBtn)

        restrictHelp = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        restrictHelp.addView(text(
            "Si Android affiche « Paramètre restreint » : ouvre les infos de l'appli, touche ⋮ en haut à droite, " +
                "puis « Autoriser les paramètres restreints », et réessaie.", 13f, mute
        ).apply { setPadding(0, dp(10), 0, dp(4)) })
        restrictHelp.addView(button("Infos de l'appli", 0xFF3A4148.toInt()) {
            startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        })
        c1.addView(restrictHelp)
        root.addView(c1)

        // --- Reglages de lecture
        val c2 = cardBox()
        c2.addView(text("Lecture", 16f, ink, bold = true))
        val speedLabel = text("", 14f, mute)
        val seek = SeekBar(this).apply {
            max = 15 // 0.25x .. 4x par pas de 0.25
            progress = ((Store.speed(this@MainActivity) / 0.25f).toInt() - 1).coerceIn(0, 15)
        }
        fun showSpeed() { speedLabel.text = "Vitesse : ${fmt((seek.progress + 1) * 0.25f)}×" }
        showSpeed()
        seek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(s: SeekBar?, p: Int, fromUser: Boolean) {
                Store.setSpeed(this@MainActivity, (p + 1) * 0.25f); showSpeed()
            }
            override fun onStartTrackingTouch(s: SeekBar?) {}
            override fun onStopTrackingTouch(s: SeekBar?) {}
        })
        c2.addView(speedLabel.apply { setPadding(0, dp(8), 0, 0) })
        c2.addView(seek)

        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(8), 0, 0)
        }
        row.addView(text("Répéter", 14f, mute))
        val reps = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_NUMBER
            setText(Store.repeats(this@MainActivity).toString())
            setTextColor(ink)
            textSize = 16f
            minWidth = dp(64)
            gravity = Gravity.CENTER
            setOnFocusChangeListener { _, has ->
                if (!has) Store.setRepeats(this@MainActivity, text.toString().toIntOrNull()?.coerceIn(1, 9999) ?: 1)
            }
        }
        row.addView(reps)
        row.addView(text("fois", 14f, mute))
        val loop = CheckBox(this).apply {
            text = "Boucle infinie"
            setTextColor(ink)
            isChecked = Store.loop(this@MainActivity)
            setOnCheckedChangeListener { _, v -> Store.setLoop(this@MainActivity, v) }
        }
        row.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f))
        row.addView(loop)
        c2.addView(row)
        c2.addView(text("Arrêt d'urgence : touche Volume bas, ou ■ sur la barre.", 13f, mute).apply {
            setPadding(0, dp(8), 0, 0)
        })
        // On sauvegarde aussi le nombre de repetitions quand on quitte l'ecran
        reps.tag = "reps"
        root.addView(c2)

        // --- Macros
        val head = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(18), 0, dp(6))
        }
        head.addView(text("Mes macros", 18f, ink, bold = true), LinearLayout.LayoutParams(0, -2, 1f))
        head.addView(smallButton("Coller") { importClipboard() })
        root.addView(head)
        list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(list)

        root.addView(text(
            "Comment faire : active TinyTouch, ouvre l'appli à automatiser, touche ● sur la barre, fais tes gestes, " +
                "touche ■. Puis ▶ pour rejouer. Touche une macro ci-dessus pour la choisir.", 13f, mute
        ).apply { setPadding(0, dp(16), 0, 0) })
    }

    override fun onResume() {
        super.onResume()
        MacroService.listener = { runOnUiThread { refresh() } }
        refresh()
    }

    override fun onPause() {
        super.onPause()
        MacroService.listener = null
        root.findViewWithTag<EditText>("reps")?.let {
            Store.setRepeats(this, it.text.toString().toIntOrNull()?.coerceIn(1, 9999) ?: 1)
        }
    }

    private fun refresh() {
        val svc = MacroService.instance
        status.text = if (svc != null) "✓ Service actif" else "Service désactivé"
        status.setTextColor(if (svc != null) 0xFF5FD38D.toInt() else red)
        serviceBtn.visibility = if (svc == null) View.VISIBLE else View.GONE
        restrictHelp.visibility = if (svc == null) View.VISIBLE else View.GONE
        barBtn.visibility = if (svc != null) View.VISIBLE else View.GONE
        barBtn.text = if (svc?.isBarShown == true) "Retour à mes applis" else "Afficher la barre flottante"
        renderList()
    }

    private fun renderList() {
        list.removeAllViews()
        val macros = Store.load(this)
        if (macros.isEmpty()) {
            list.addView(text("Aucune macro pour l'instant.", 14f, mute))
            return
        }
        val sel = Store.selected(this).coerceIn(0, macros.size - 1)
        macros.forEachIndexed { i, m ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(14), dp(8), dp(6), dp(8))
                background = GradientDrawable().apply {
                    cornerRadius = dp(14).toFloat()
                    setColor(card)
                    if (i == sel) setStroke(dp(2), blue)
                }
                layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, dp(8)) }
                setOnClickListener { Store.setSelected(this@MainActivity, i); renderList() }
            }
            val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
            col.addView(text((if (i == sel) "▶ " else "") + m.name, 16f, ink, bold = i == sel))
            col.addView(text("${m.strokes.size} gestes · ${fmt(m.length / 1000f)} s", 13f, mute))
            row.addView(col, LinearLayout.LayoutParams(0, -2, 1f))
            row.addView(smallButton("✎") { rename(i) })
            row.addView(smallButton("⧉") { copy(m) })
            row.addView(smallButton("✕") { delete(i) })
            list.addView(row)
        }
    }

    private fun rename(i: Int) {
        val macros = Store.load(this)
        val m = macros.getOrNull(i) ?: return
        val input = EditText(this).apply { setText(m.name); setSelection(m.name.length) }
        AlertDialog.Builder(this)
            .setTitle("Renommer")
            .setView(input)
            .setPositiveButton("OK") { _, _ ->
                m.name = input.text.toString().trim().ifEmpty { m.name }
                Store.save(this, macros); renderList()
            }
            .setNegativeButton("Annuler", null)
            .show()
    }

    private fun delete(i: Int) {
        val macros = Store.load(this)
        val m = macros.getOrNull(i) ?: return
        AlertDialog.Builder(this)
            .setTitle("Supprimer « ${m.name} » ?")
            .setPositiveButton("Supprimer") { _, _ ->
                macros.removeAt(i)
                Store.save(this, macros)
                val sel = Store.selected(this)
                if (sel >= i && sel > 0) Store.setSelected(this, sel - 1)
                renderList()
            }
            .setNegativeButton("Annuler", null)
            .show()
    }

    private fun copy(m: Macro) {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText("TinyTouch", Store.toJson(m).toString()))
        Toast.makeText(this, "Macro copiée : colle-la à un ami, il fera « Coller »", Toast.LENGTH_SHORT).show()
    }

    private fun importClipboard() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val txt = cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString()
        try {
            val m = Store.fromJson(JSONObject(txt ?: ""))
            if (m.strokes.isEmpty()) throw IllegalArgumentException()
            val macros = Store.load(this)
            macros.add(m)
            Store.save(this, macros)
            Store.setSelected(this, macros.size - 1)
            renderList()
            Toast.makeText(this, "« ${m.name} » importée", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Toast.makeText(this, "Le presse-papiers ne contient pas une macro TinyTouch", Toast.LENGTH_SHORT).show()
        }
    }

    // ---------------------------------------------------------------- petits outils d'interface

    private fun fmt(f: Float): String =
        if (f == f.toInt().toFloat()) f.toInt().toString() else String.format("%.2f", f).trimEnd('0').trimEnd('.', ',')

    private fun text(s: String, size: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
        text = s
        textSize = size
        setTextColor(color)
        if (bold) typeface = Typeface.DEFAULT_BOLD
    }

    private fun cardBox() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(dp(16), dp(14), dp(16), dp(14))
        background = GradientDrawable().apply { cornerRadius = dp(18).toFloat(); setColor(card) }
        layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, dp(12)) }
    }

    private fun button(label: String, color: Int, onClick: () -> Unit) = Button(this).apply {
        text = label
        isAllCaps = false
        textSize = 15f
        setTextColor(Color.WHITE)
        background = GradientDrawable().apply { cornerRadius = dp(12).toFloat(); setColor(color) }
        layoutParams = LinearLayout.LayoutParams(-1, dp(50)).apply { setMargins(0, dp(10), 0, 0) }
        setOnClickListener { onClick() }
    }

    private fun smallButton(label: String, onClick: () -> Unit) = TextView(this).apply {
        text = label
        textSize = 18f
        setTextColor(ink)
        gravity = Gravity.CENTER
        layoutParams = LinearLayout.LayoutParams(dp(44), dp(44))
        setOnClickListener { onClick() }
    }.also {
        if (label.length > 2) {
            it.textSize = 14f
            it.layoutParams = LinearLayout.LayoutParams(-2, dp(44))
            it.setPadding(dp(12), 0, dp(12), 0)
            it.background = GradientDrawable().apply { cornerRadius = dp(10).toFloat(); setColor(card) }
        }
    }
}
