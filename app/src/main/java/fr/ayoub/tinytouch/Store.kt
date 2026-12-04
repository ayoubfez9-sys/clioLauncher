package fr.ayoub.tinytouch

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** Un point d'un geste : position a l'ecran et temps (ms) depuis le debut du geste. */
data class Pt(val x: Float, val y: Float, val t: Long)

/** Un geste = un doigt pose, deplace puis leve. start = ms depuis le debut de la macro. */
data class Stroke(val start: Long, val pts: List<Pt>) {
    val dur: Long get() = maxOf(1L, pts.last().t)
}

data class Macro(var name: String, val strokes: List<Stroke>) {
    val length: Long get() = strokes.lastOrNull()?.let { it.start + it.dur } ?: 0L
}

object Store {
    private fun file(ctx: Context) = File(ctx.filesDir, "macros.json")
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("tt", Context.MODE_PRIVATE)

    fun load(ctx: Context): MutableList<Macro> = try {
        val f = file(ctx)
        if (!f.exists()) mutableListOf() else fromJsonArray(JSONArray(f.readText()))
    } catch (e: Exception) {
        mutableListOf()
    }

    fun save(ctx: Context, list: List<Macro>) {
        val arr = JSONArray()
        list.forEach { arr.put(toJson(it)) }
        file(ctx).writeText(arr.toString())
    }

    fun toJson(m: Macro): JSONObject {
        val strokes = JSONArray()
        for (s in m.strokes) {
            val p = JSONArray()
            for (pt in s.pts) p.put(JSONArray().put(pt.x.toDouble()).put(pt.y.toDouble()).put(pt.t))
            strokes.put(JSONObject().put("s", s.start).put("p", p))
        }
        return JSONObject().put("name", m.name).put("strokes", strokes)
    }

    fun fromJson(o: JSONObject): Macro {
        val strokes = mutableListOf<Stroke>()
        val arr = o.getJSONArray("strokes")
        for (i in 0 until arr.length()) {
            val so = arr.getJSONObject(i)
            val p = so.getJSONArray("p")
            val pts = mutableListOf<Pt>()
            for (j in 0 until p.length()) {
                val a = p.getJSONArray(j)
                pts.add(Pt(a.getDouble(0).toFloat(), a.getDouble(1).toFloat(), a.getLong(2)))
            }
            if (pts.isNotEmpty()) strokes.add(Stroke(so.getLong("s"), pts))
        }
        return Macro(o.optString("name", "Macro"), strokes)
    }

    private fun fromJsonArray(arr: JSONArray): MutableList<Macro> {
        val out = mutableListOf<Macro>()
        for (i in 0 until arr.length()) out.add(fromJson(arr.getJSONObject(i)))
        return out
    }

    // Reglages
    fun selected(ctx: Context) = prefs(ctx).getInt("sel", 0)
    fun setSelected(ctx: Context, i: Int) = prefs(ctx).edit().putInt("sel", i).apply()
    fun speed(ctx: Context) = prefs(ctx).getFloat("speed", 1f)
    fun setSpeed(ctx: Context, v: Float) = prefs(ctx).edit().putFloat("speed", v).apply()
    fun repeats(ctx: Context) = prefs(ctx).getInt("reps", 1)
    fun setRepeats(ctx: Context, v: Int) = prefs(ctx).edit().putInt("reps", v).apply()
    fun loop(ctx: Context) = prefs(ctx).getBoolean("loop", false)
    fun setLoop(ctx: Context, v: Boolean) = prefs(ctx).edit().putBoolean("loop", v).apply()

    fun current(ctx: Context): Macro? {
        val l = load(ctx)
        return l.getOrNull(selected(ctx)) ?: l.firstOrNull()
    }
}
