package com.velvetrope.app.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Persona

/** A brass-ringed portrait of the bouncer, drawn in code so it looks the same on every phone. */
@Composable
fun PersonaPortrait(persona: Persona, size: Dp, modifier: Modifier = Modifier, breathe: Boolean = false) {
    val scale = if (breathe) {
        val t = rememberInfiniteTransition(label = "breathe")
        val s by t.animateFloat(
            initialValue = 1f,
            targetValue = 1.035f,
            animationSpec = infiniteRepeatable(tween(1800, easing = FastOutSlowInEasing), RepeatMode.Reverse),
            label = "scale",
        )
        s
    } else 1f
    Box(
        modifier
            .size(size)
            .scale(scale)
            .border(size * 0.045f, Brush.sweepGradient(listOf(Velvet.BrassLight, Velvet.BrassDark, Velvet.Brass, Velvet.BrassLight)), CircleShape)
            .padding(size * 0.045f)
            .clip(CircleShape),
    ) {
        Canvas(Modifier.fillMaxSize()) { drawPortrait(persona) }
    }
}

private fun DrawScope.drawPortrait(persona: Persona) {
    val s = size.minDimension
    fun o(x: Float, y: Float) = Offset(x * s, y * s)
    fun sz(w: Float, h: Float) = Size(w * s, h * s)

    val (bg, skin, outfit) = when (persona) {
        Persona.BIG_MO -> Triple(Color(0xFF5A0E2A), Color(0xFF7B4A2E), Color(0xFF141018))
        Persona.NANA -> Triple(Color(0xFF4A2A5E), Color(0xFFF2C9A8), Color(0xFF9B7BB8))
        Persona.SARGE -> Triple(Color(0xFF2E3A1A), Color(0xFFB97A4F), Color(0xFF4B5A2A))
        Persona.AMBROSE -> Triple(Color(0xFF1C2A3E), Color(0xFFF0C9A2), Color(0xFF0E0C12))
    }
    val shade = skin.darken(0.82f)
    val ink = Color(0xFF1A1014)

    drawRect(Brush.radialGradient(listOf(bg.lighten(1.5f), bg, bg.darken(0.6f)), center = o(0.5f, 0.35f), radius = s * 0.75f))

    // Shoulders and neck
    drawOval(outfit, topLeft = o(0.04f, 0.74f), size = sz(0.92f, 0.62f))
    drawRoundRect(shade, topLeft = o(0.42f, 0.58f), size = sz(0.16f, 0.22f), cornerRadius = CornerRadius(s * 0.04f))

    // Hair behind the head
    when (persona) {
        Persona.NANA -> {
            drawCircle(Color(0xFFDCD8E4), radius = s * 0.10f, center = o(0.5f, 0.17f))
            drawOval(Color(0xFFCFCAD9), topLeft = o(0.26f, 0.19f), size = sz(0.48f, 0.34f))
        }
        Persona.AMBROSE -> drawOval(Color(0xFF2B2024), topLeft = o(0.28f, 0.19f), size = sz(0.44f, 0.30f))
        else -> Unit
    }

    // Ears and head
    drawOval(shade, topLeft = o(0.25f, 0.42f), size = sz(0.08f, 0.11f))
    drawOval(shade, topLeft = o(0.67f, 0.42f), size = sz(0.08f, 0.11f))
    drawOval(skin, topLeft = o(0.29f, 0.22f), size = sz(0.42f, 0.48f))

    when (persona) {
        Persona.BIG_MO -> {
            drawOval(Color.White.copy(alpha = 0.16f), topLeft = o(0.36f, 0.25f), size = sz(0.14f, 0.07f))
            // Suit: white shirt V and tie
            val shirt = Path().apply { moveTo(0.42f * s, 0.77f * s); lineTo(0.58f * s, 0.77f * s); lineTo(0.5f * s, 0.98f * s); close() }
            drawPath(shirt, Color.White)
            val tie = Path().apply { moveTo(0.475f * s, 0.80f * s); lineTo(0.525f * s, 0.80f * s); lineTo(0.515f * s, 0.98f * s); lineTo(0.485f * s, 0.98f * s); close() }
            drawPath(tie, Color(0xFF8E1238))
            // Sunglasses
            drawRoundRect(Color(0xFF07070A), topLeft = o(0.325f, 0.395f), size = sz(0.155f, 0.085f), cornerRadius = CornerRadius(s * 0.025f))
            drawRoundRect(Color(0xFF07070A), topLeft = o(0.52f, 0.395f), size = sz(0.155f, 0.085f), cornerRadius = CornerRadius(s * 0.025f))
            drawLine(Color(0xFF07070A), o(0.47f, 0.41f), o(0.53f, 0.41f), strokeWidth = s * 0.02f)
            drawLine(Velvet.NeonCyan.copy(alpha = 0.7f), o(0.35f, 0.415f), o(0.40f, 0.415f), strokeWidth = s * 0.012f, cap = StrokeCap.Round)
            drawLine(Velvet.NeonCyan.copy(alpha = 0.7f), o(0.545f, 0.415f), o(0.595f, 0.415f), strokeWidth = s * 0.012f, cap = StrokeCap.Round)
            // Flat mouth
            drawLine(ink, o(0.44f, 0.585f), o(0.56f, 0.585f), strokeWidth = s * 0.018f, cap = StrokeCap.Round)
            // Earpiece coil
            val coil = Path().apply {
                moveTo(0.72f * s, 0.50f * s)
                cubicTo(0.78f * s, 0.58f * s, 0.66f * s, 0.64f * s, 0.72f * s, 0.72f * s)
                cubicTo(0.76f * s, 0.77f * s, 0.70f * s, 0.80f * s, 0.69f * s, 0.84f * s)
            }
            drawPath(coil, Color(0xFFEDE6F2), style = Stroke(s * 0.012f, cap = StrokeCap.Round))
        }

        Persona.NANA -> {
            // Hair fringe over the forehead
            drawArc(Color(0xFFDCD8E4), 180f, 180f, true, topLeft = o(0.29f, 0.21f), size = sz(0.42f, 0.2f))
            // Glasses
            drawCircle(Velvet.Brass, radius = s * 0.062f, center = o(0.42f, 0.455f), style = Stroke(s * 0.014f))
            drawCircle(Velvet.Brass, radius = s * 0.062f, center = o(0.58f, 0.455f), style = Stroke(s * 0.014f))
            drawLine(Velvet.Brass, o(0.482f, 0.45f), o(0.518f, 0.45f), strokeWidth = s * 0.012f)
            drawCircle(ink, radius = s * 0.014f, center = o(0.42f, 0.46f))
            drawCircle(ink, radius = s * 0.014f, center = o(0.58f, 0.46f))
            // Cheeks and smile
            drawCircle(Color(0xFFFF8FA8).copy(alpha = 0.45f), radius = s * 0.035f, center = o(0.37f, 0.54f))
            drawCircle(Color(0xFFFF8FA8).copy(alpha = 0.45f), radius = s * 0.035f, center = o(0.63f, 0.54f))
            drawArc(ink, 20f, 140f, false, topLeft = o(0.43f, 0.53f), size = sz(0.14f, 0.07f), style = Stroke(s * 0.016f, cap = StrokeCap.Round))
            // Pearls
            for (i in 0..8) {
                val t = i / 8f
                val x = 0.36f + 0.28f * t
                val y = 0.79f + 0.06f * (1f - (2f * t - 1f) * (2f * t - 1f))
                drawCircle(Color(0xFFFFF7EE), radius = s * 0.016f, center = o(x, y))
            }
        }

        Persona.SARGE -> {
            // Angry brows and eyes
            drawLine(ink, o(0.36f, 0.40f), o(0.46f, 0.43f), strokeWidth = s * 0.028f, cap = StrokeCap.Round)
            drawLine(ink, o(0.64f, 0.40f), o(0.54f, 0.43f), strokeWidth = s * 0.028f, cap = StrokeCap.Round)
            drawCircle(ink, radius = s * 0.016f, center = o(0.42f, 0.475f))
            drawCircle(ink, radius = s * 0.016f, center = o(0.58f, 0.475f))
            // Shouting mouth
            drawOval(Color(0xFF4A0E16), topLeft = o(0.43f, 0.54f), size = sz(0.14f, 0.10f))
            drawRoundRect(Color.White, topLeft = o(0.45f, 0.545f), size = sz(0.10f, 0.02f), cornerRadius = CornerRadius(s * 0.008f))
            // Collar
            val collar = Path().apply { moveTo(0.40f * s, 0.76f * s); lineTo(0.5f * s, 0.86f * s); lineTo(0.60f * s, 0.76f * s); lineTo(0.56f * s, 0.74f * s); lineTo(0.5f * s, 0.80f * s); lineTo(0.44f * s, 0.74f * s); close() }
            drawPath(collar, Color(0xFF3A4720))
            // Campaign hat
            val olive = Color(0xFF5B6B32)
            drawOval(olive.darken(0.8f), topLeft = o(0.10f, 0.275f), size = sz(0.80f, 0.11f))
            val crown = Path().apply {
                moveTo(0.30f * s, 0.32f * s)
                lineTo(0.35f * s, 0.12f * s)
                quadraticTo(0.5f * s, 0.19f * s, 0.65f * s, 0.12f * s)
                lineTo(0.70f * s, 0.32f * s)
                close()
            }
            drawPath(crown, olive)
            drawRect(Color(0xFF3B2A14), topLeft = o(0.305f, 0.28f), size = sz(0.39f, 0.035f))
        }

        Persona.AMBROSE -> {
            // Slick hair with a side part
            drawArc(Color(0xFF2B2024), 180f, 180f, true, topLeft = o(0.29f, 0.205f), size = sz(0.42f, 0.2f))
            drawLine(Color(0xFF55444A), o(0.42f, 0.22f), o(0.45f, 0.30f), strokeWidth = s * 0.01f)
            // Unimpressed eyes
            drawLine(ink, o(0.37f, 0.455f), o(0.46f, 0.455f), strokeWidth = s * 0.018f, cap = StrokeCap.Round)
            drawLine(ink, o(0.54f, 0.455f), o(0.63f, 0.455f), strokeWidth = s * 0.018f, cap = StrokeCap.Round)
            drawLine(ink, o(0.37f, 0.415f), o(0.46f, 0.405f), strokeWidth = s * 0.012f, cap = StrokeCap.Round)
            drawLine(ink, o(0.54f, 0.405f), o(0.63f, 0.415f), strokeWidth = s * 0.012f, cap = StrokeCap.Round)
            // Monocle and chain
            drawCircle(Velvet.Brass, radius = s * 0.068f, center = o(0.585f, 0.46f), style = Stroke(s * 0.014f))
            val chain = Path().apply { moveTo(0.65f * s, 0.49f * s); quadraticTo(0.74f * s, 0.62f * s, 0.66f * s, 0.80f * s) }
            drawPath(chain, Velvet.Brass, style = Stroke(s * 0.008f, cap = StrokeCap.Round))
            // Mustache
            val stache = Path().apply {
                moveTo(0.5f * s, 0.55f * s)
                cubicTo(0.46f * s, 0.53f * s, 0.40f * s, 0.55f * s, 0.38f * s, 0.53f * s)
                cubicTo(0.40f * s, 0.58f * s, 0.47f * s, 0.585f * s, 0.5f * s, 0.565f * s)
                cubicTo(0.53f * s, 0.585f * s, 0.60f * s, 0.58f * s, 0.62f * s, 0.53f * s)
                cubicTo(0.60f * s, 0.55f * s, 0.54f * s, 0.53f * s, 0.5f * s, 0.55f * s)
                close()
            }
            drawPath(stache, Color(0xFF2B2024))
            // Wing collar and bow tie
            val collar = Path().apply { moveTo(0.42f * s, 0.76f * s); lineTo(0.58f * s, 0.76f * s); lineTo(0.5f * s, 0.84f * s); close() }
            drawPath(collar, Color.White)
            val bow = Path().apply {
                moveTo(0.5f * s, 0.815f * s)
                lineTo(0.43f * s, 0.79f * s); lineTo(0.43f * s, 0.84f * s); close()
                moveTo(0.5f * s, 0.815f * s)
                lineTo(0.57f * s, 0.79f * s); lineTo(0.57f * s, 0.84f * s); close()
            }
            drawPath(bow, Color(0xFF0E0C12))
        }
    }
}

private fun Color.darken(f: Float) = Color(red * f, green * f, blue * f, alpha)
private fun Color.lighten(f: Float) = Color((red * f).coerceAtMost(1f), (green * f).coerceAtMost(1f), (blue * f).coerceAtMost(1f), alpha)
