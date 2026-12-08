package com.velvetrope.app.guard

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.core.graphics.drawable.toBitmap
import com.velvetrope.app.gate.GateActivity

/**
 * Bank-safe mode: a home-screen icon per guarded app that opens the door first.
 * No overlay permission is needed for this path.
 */
object DoorShortcuts {
    fun supported(context: Context): Boolean = ShortcutManagerCompat.isRequestPinShortcutSupported(context)

    fun pin(context: Context, app: String, label: String): Boolean {
        val shortcut = ShortcutInfoCompat.Builder(context, "door:$app")
            .setShortLabel(label)
            .setLongLabel("$label · through the door")
            .setIcon(IconCompat.createWithBitmap(badgedIcon(context, app)))
            .setIntent(GateActivity.doorIntent(context, app))
            .build()
        return runCatching { ShortcutManagerCompat.requestPinShortcut(context, shortcut, null) }.getOrDefault(false)
    }

    /** The app's own icon with a small velvet-rope badge, so the door is easy to tell apart. */
    private fun badgedIcon(context: Context, app: String): Bitmap {
        val size = 192
        val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(out)
        runCatching {
            val icon = context.packageManager.getApplicationIcon(app).toBitmap(size - 24, size - 24)
            canvas.drawBitmap(icon, 12f, 4f, null)
        }
        val cx = size * 0.76f
        val cy = size * 0.76f
        val r = size * 0.2f
        val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF6B1238.toInt() }
        val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFFE9B872.toInt()
            style = Paint.Style.STROKE
            strokeWidth = size * 0.035f
        }
        canvas.drawCircle(cx, cy, r, fill)
        canvas.drawCircle(cx, cy, r, ring)
        // Two posts and a sagging rope.
        val post = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFFE9B872.toInt()
            strokeWidth = size * 0.03f
            strokeCap = Paint.Cap.ROUND
        }
        val left = cx - r * 0.5f
        val right = cx + r * 0.5f
        canvas.drawLine(left, cy - r * 0.45f, left, cy + r * 0.5f, post)
        canvas.drawLine(right, cy - r * 0.45f, right, cy + r * 0.5f, post)
        val rope = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFFFF3D8B.toInt()
            style = Paint.Style.STROKE
            strokeWidth = size * 0.035f
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawArc(RectF(left, cy - r * 0.75f, right, cy + r * 0.15f), 20f, 140f, false, rope)
        return out
    }
}
