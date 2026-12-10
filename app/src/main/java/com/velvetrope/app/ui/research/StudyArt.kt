package com.velvetrope.app.ui.research

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.DmSans
import com.velvetrope.app.ui.theme.Velvet
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Each shelf has its own light: pink for time, brass for habits, mint for what helps. */
val StudyGroup.accent: Color
    get() = when (this) {
        StudyGroup.TIME -> Velvet.NeonPink
        StudyGroup.HABIT -> Velvet.Brass
        StudyGroup.HELPS -> Velvet.Mint
    }

/**
 * A small picture for each study, drawn in code in the club's colours (no images, nothing downloaded).
 * The drawing sits in a centred square, so the same art works as a thumbnail and as a wide banner.
 */
@Composable
fun StudyArt(study: Study, modifier: Modifier = Modifier, corner: Dp = 18.dp) {
    val accent = study.group.accent
    val measurer = rememberTextMeasurer()
    val shape = RoundedCornerShape(corner)
    Canvas(
        modifier
            .clip(shape)
            .background(Brush.linearGradient(listOf(accent.copy(alpha = 0.20f), Velvet.Surface2, Velvet.Night)))
            .border(1.dp, accent.copy(alpha = 0.35f), shape),
    ) {
        val glow = size.minDimension * 0.62f
        drawCircle(Brush.radialGradient(listOf(accent.copy(alpha = 0.22f), Color.Transparent), center, glow), glow, center)
        val s = size.minDimension * 0.8f
        translate((size.width - s) / 2f, (size.height - s) / 2f) {
            when (study) {
                Study.WORLD -> dayDial(s, measurer)
                Study.GUESSES -> guessBars(s, measurer)
                Study.CHECKING -> checkLoop(s)
                Study.EMPTY -> emptyFeed(s)
                Study.PAUSE -> pauseRope(s, measurer)
            }
        }
    }
}

private fun polar(c: Offset, r: Float, degrees: Float): Offset {
    val a = degrees * PI.toFloat() / 180f
    return Offset(c.x + r * cos(a), c.y + r * sin(a))
}

private fun DrawScope.label(measurer: TextMeasurer, text: String, center: Offset, px: Float, color: Color) {
    val layout = measurer.measure(text, TextStyle(fontFamily = DmSans, fontWeight = FontWeight.Bold, fontSize = (px / (density * fontScale)).sp, color = color))
    drawText(layout, topLeft = Offset(center.x - layout.size.width / 2f, center.y - layout.size.height / 2f))
}

/** A 24-hour dial with the day's social media slice lit up. */
private fun DrawScope.dayDial(s: Float, measurer: TextMeasurer) {
    val c = Offset(s / 2f, s / 2f)
    val r = s * 0.44f
    drawCircle(Velvet.Outline, r, c, style = Stroke(s * 0.022f))
    for (h in 0 until 24) {
        val a = h * 15f - 90f
        val inner = if (h % 6 == 0) r * 0.80f else r * 0.88f
        drawLine(if (h % 6 == 0) Velvet.TextDim else Velvet.TextFaint, polar(c, inner, a), polar(c, r * 0.96f, a), strokeWidth = s * 0.014f, cap = StrokeCap.Round)
    }
    val sweep = 141f / 1440f * 360f
    val wedge = r * 0.86f
    drawArc(Velvet.NeonPink.copy(alpha = 0.3f), -90f, sweep, true, Offset(c.x - r, c.y - r), Size(r * 2, r * 2))
    drawArc(
        Brush.sweepGradient(listOf(Velvet.VelvetRed, Velvet.NeonPink), c),
        -90f, sweep, true,
        Offset(c.x - wedge, c.y - wedge), Size(wedge * 2, wedge * 2),
    )
    drawCircle(Velvet.BrassLight, s * 0.03f, c)
    label(measurer, "2h 21m", Offset(c.x, c.y + r * 0.42f), s * 0.1f, Velvet.Text)
}

/** A short dashed "guess" beside a tall real count. */
private fun DrawScope.guessBars(s: Float, measurer: TextMeasurer) {
    val base = s * 0.88f
    val bar = s * 0.24f
    val corner = CornerRadius(s * 0.04f)
    val guessX = s * 0.17f
    val guessH = s * 0.28f
    drawRoundRect(
        Velvet.TextDim,
        topLeft = Offset(guessX, base - guessH),
        size = Size(bar, guessH),
        cornerRadius = corner,
        style = Stroke(s * 0.02f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(s * 0.045f, s * 0.03f))),
    )
    label(measurer, "?", Offset(guessX + bar / 2f, base - guessH - s * 0.13f), s * 0.2f, Velvet.Brass)
    val realX = s * 0.58f
    val realH = s * 0.72f
    drawRoundRect(Velvet.NeonPink.copy(alpha = 0.25f), Offset(realX - s * 0.03f, base - realH - s * 0.03f), Size(bar + s * 0.06f, realH + s * 0.03f), CornerRadius(s * 0.07f))
    drawRoundRect(
        Brush.verticalGradient(listOf(Velvet.NeonPink, Velvet.VelvetDeep), startY = base - realH, endY = base),
        topLeft = Offset(realX, base - realH),
        size = Size(bar, realH),
        cornerRadius = corner,
    )
    drawLine(Velvet.Outline, Offset(s * 0.06f, base), Offset(s * 0.94f, base), strokeWidth = s * 0.018f, cap = StrokeCap.Round)
}

/** A phone with a waiting dot, caught in a loop. */
private fun DrawScope.checkLoop(s: Float) {
    val c = Offset(s / 2f, s / 2f)
    val r = s * 0.44f
    val start = -40f
    val sweep = 285f
    drawArc(Velvet.Brass, start, sweep, false, Offset(c.x - r, c.y - r), Size(r * 2, r * 2), style = Stroke(s * 0.035f, cap = StrokeCap.Round))
    val end = start + sweep
    val tip = polar(c, r, end)
    val rad = end * PI.toFloat() / 180f
    val along = Offset(-sin(rad), cos(rad))
    val out = Offset(cos(rad), sin(rad))
    val h = s * 0.1f
    drawPath(
        Path().apply {
            moveTo(tip.x + along.x * h * 0.9f, tip.y + along.y * h * 0.9f)
            lineTo(tip.x - along.x * h * 0.3f + out.x * h * 0.65f, tip.y - along.y * h * 0.3f + out.y * h * 0.65f)
            lineTo(tip.x - along.x * h * 0.3f - out.x * h * 0.65f, tip.y - along.y * h * 0.3f - out.y * h * 0.65f)
            close()
        },
        Velvet.Brass,
    )
    val w = s * 0.32f
    val ph = s * 0.52f
    val left = c.x - w / 2f
    val top = c.y - ph / 2f
    drawRoundRect(Velvet.Surface2, Offset(left, top), Size(w, ph), CornerRadius(s * 0.06f))
    drawRoundRect(Velvet.TextDim, Offset(left, top), Size(w, ph), CornerRadius(s * 0.06f), style = Stroke(s * 0.025f))
    for (i in 0 until 3) {
        val y = top + ph * (0.32f + i * 0.17f)
        drawLine(Velvet.Outline, Offset(left + w * 0.2f, y), Offset(left + w * (if (i == 2) 0.55f else 0.8f), y), strokeWidth = s * 0.03f, cap = StrokeCap.Round)
    }
    val dot = Offset(left + w - s * 0.01f, top + s * 0.01f)
    drawCircle(Velvet.NeonPink.copy(alpha = 0.35f), s * 0.085f, dot)
    drawCircle(Velvet.NeonPink, s * 0.055f, dot)
}

/** Feed cards fading away, with an hourglass running. */
private fun DrawScope.emptyFeed(s: Float) {
    val cardW = s * 0.62f
    val cardH = s * 0.17f
    for (i in 0 until 4) {
        val a = 1f - i * 0.24f
        val top = s * 0.06f + i * s * 0.22f
        val left = s * 0.06f
        drawRoundRect(Velvet.Surface2.copy(alpha = a), Offset(left, top), Size(cardW, cardH), CornerRadius(s * 0.035f))
        drawRoundRect(Velvet.Outline.copy(alpha = a), Offset(left, top), Size(cardW, cardH), CornerRadius(s * 0.035f), style = Stroke(s * 0.012f))
        val thumb = cardH * 0.62f
        drawRoundRect(Velvet.Brass.copy(alpha = 0.55f * a), Offset(left + cardH * 0.19f, top + cardH * 0.19f), Size(thumb, thumb), CornerRadius(s * 0.02f))
        val x0 = left + cardH * 0.19f + thumb + s * 0.04f
        drawLine(Velvet.TextFaint.copy(alpha = a), Offset(x0, top + cardH * 0.38f), Offset(left + cardW * 0.88f, top + cardH * 0.38f), strokeWidth = s * 0.022f, cap = StrokeCap.Round)
        drawLine(Velvet.TextFaint.copy(alpha = a * 0.7f), Offset(x0, top + cardH * 0.66f), Offset(left + cardW * 0.62f, top + cardH * 0.66f), strokeWidth = s * 0.022f, cap = StrokeCap.Round)
    }
    // Hourglass.
    val cx = s * 0.84f
    val top = s * 0.52f
    val hh = s * 0.36f
    val hw = s * 0.2f
    val glass = Path().apply {
        moveTo(cx - hw / 2f, top)
        lineTo(cx + hw / 2f, top)
        lineTo(cx, top + hh / 2f)
        lineTo(cx + hw / 2f, top + hh)
        lineTo(cx - hw / 2f, top + hh)
        lineTo(cx, top + hh / 2f)
        close()
    }
    val sand = Path().apply {
        moveTo(cx, top + hh * 0.66f)
        lineTo(cx + hw * 0.36f, top + hh)
        lineTo(cx - hw * 0.36f, top + hh)
        close()
    }
    drawPath(sand, Velvet.Brass)
    drawLine(Velvet.Brass, Offset(cx, top + hh * 0.5f), Offset(cx, top + hh * 0.9f), strokeWidth = s * 0.012f)
    drawPath(glass, Velvet.BrassLight, style = Stroke(s * 0.022f))
    drawLine(Velvet.BrassDark, Offset(cx - hw * 0.65f, top), Offset(cx + hw * 0.65f, top), strokeWidth = s * 0.03f, cap = StrokeCap.Round)
    drawLine(Velvet.BrassDark, Offset(cx - hw * 0.65f, top + hh), Offset(cx + hw * 0.65f, top + hh), strokeWidth = s * 0.03f, cap = StrokeCap.Round)
}

/** A little velvet rope under a pause sign, and the drop it made. */
private fun DrawScope.pauseRope(s: Float, measurer: TextMeasurer) {
    // Pause sign and the figure.
    val barW = s * 0.075f
    val barTop = s * 0.1f
    val barH = s * 0.26f
    listOf(s * 0.17f, s * 0.29f).forEach { x ->
        drawRoundRect(Velvet.Mint.copy(alpha = 0.3f), Offset(x - s * 0.02f, barTop - s * 0.02f), Size(barW + s * 0.04f, barH + s * 0.04f), CornerRadius(s * 0.05f))
        drawRoundRect(Velvet.Mint, Offset(x, barTop), Size(barW, barH), CornerRadius(s * 0.03f))
    }
    label(measurer, "−57%", Offset(s * 0.68f, barTop + barH / 2f), s * 0.17f, Velvet.Mint)
    // Posts.
    val postTop = s * 0.56f
    val postBottom = s * 0.9f
    listOf(s * 0.16f, s * 0.84f).forEach { x ->
        drawRoundRect(Velvet.BrassDark, Offset(x - s * 0.1f, postBottom - s * 0.02f), Size(s * 0.2f, s * 0.05f), CornerRadius(s * 0.025f))
        drawRoundRect(
            Brush.horizontalGradient(listOf(Velvet.BrassDark, Velvet.BrassLight, Velvet.Brass), startX = x - s * 0.03f, endX = x + s * 0.03f),
            Offset(x - s * 0.03f, postTop),
            Size(s * 0.06f, postBottom - postTop),
            CornerRadius(s * 0.02f),
        )
        drawCircle(Velvet.BrassLight, s * 0.05f, Offset(x, postTop))
    }
    val rope = Path().apply {
        moveTo(s * 0.19f, postTop + s * 0.04f)
        quadraticTo(s * 0.5f, s * 0.92f, s * 0.81f, postTop + s * 0.04f)
    }
    drawPath(rope, Velvet.VelvetDeep, style = Stroke(s * 0.06f, cap = StrokeCap.Round))
    drawPath(rope, Velvet.VelvetRed, style = Stroke(s * 0.04f, cap = StrokeCap.Round))
    drawPath(rope, Velvet.NeonPink.copy(alpha = 0.5f), style = Stroke(s * 0.012f, cap = StrokeCap.Round))
}
