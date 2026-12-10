package com.velvetrope.app.ui.components

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import com.velvetrope.app.ui.theme.Velvet
import kotlin.math.atan2

/**
 * Two polished brass stanchions with a velvet rope slung between them, drawn like the real thing:
 * weighted domed bases, lit cylindrical posts with collars, ball finials, a heavy rope with a sheen
 * along its top and a pink rim from the neon, and bell-shaped brass snaps on rings.
 * When [open] turns true the rope unhooks from the right post and swings down.
 */
@Composable
fun VelvetRope(open: Boolean, modifier: Modifier = Modifier, locked: Boolean = false) {
    val progress by animateFloatAsState(
        targetValue = if (open) 1f else 0f,
        animationSpec = spring(dampingRatio = 0.42f, stiffness = Spring.StiffnessVeryLow),
        label = "rope",
    )
    Canvas(modifier) {
        val pw = minOf(size.width * 0.03f, size.height * 0.11f)
        val floorY = size.height * 0.95f
        val topY = size.height * 0.30f
        val leftX = size.width * 0.11f
        val rightX = size.width * 0.89f

        val leftPost = drawStanchion(leftX, topY, floorY, pw, ringSide = 1f)
        val rightPost = drawStanchion(rightX, topY, floorY, pw, ringSide = -1f)

        val t = minOf(size.height * 0.11f, pw * 1.1f)
        val start = leftPost
        val closedEnd = rightPost
        val ropeLen = closedEnd.x - start.x
        // Unhooked, the rope drops from the left ring and lies along the floor.
        val openEnd = Offset(start.x + ropeLen * 0.24f, floorY - t * 0.55f)
        val end = lerp(closedEnd, openEnd, progress)
        // Closed: for a quadratic curve the lowest point sits half way to the control point.
        val closedControl = Offset((start.x + closedEnd.x) / 2f, start.y + size.height * 0.34f * 2f)
        val openControl = Offset(start.x + ropeLen * 0.02f, floorY - t * 0.3f)
        val control = lerp(closedControl, openControl, progress)
        val rope = Path().apply {
            moveTo(start.x, start.y)
            quadraticTo(control.x, control.y, end.x, end.y)
        }
        drawVelvet(rope, t)

        // Snaps point along the rope where it leaves each ring.
        drawSnap(start, angleOf(control, start), t)
        drawSnap(end, angleOf(control, end), t)

        // Locked: a padlock hangs from the lowest point of the rope.
        if (locked && progress < 0.05f) {
            val low = Offset(0.25f * start.x + 0.5f * control.x + 0.25f * end.x, 0.25f * start.y + 0.5f * control.y + 0.25f * end.y)
            drawPadlock(low, t)
        }
    }
}

/** A brass padlock whose shackle loops over the rope at [hook]. */
private fun DrawScope.drawPadlock(hook: Offset, t: Float) {
    // The shackle rises above the rope and the body hangs just under it, clear of anything below.
    val w = t * 2.4f
    val h = t * 1.9f
    val r = t * 0.55f
    val shackleTop = hook.y - t * 0.95f
    val bodyTop = hook.y + t * 0.55f
    val shackle = Path().apply {
        moveTo(hook.x - r, bodyTop + t * 0.3f)
        lineTo(hook.x - r, shackleTop + r)
        arcTo(Rect(hook.x - r, shackleTop, hook.x + r, shackleTop + 2f * r), 180f, 180f, false)
        lineTo(hook.x + r, bodyTop + t * 0.3f)
    }
    drawPath(shackle, BrassShadow, style = Stroke(t * 0.62f, cap = StrokeCap.Round))
    drawPath(shackle, cylinder(hook.x - r - t * 0.3f, hook.x + r + t * 0.3f), style = Stroke(t * 0.42f, cap = StrokeCap.Round))
    // Shadow under the body, then the body itself.
    drawRoundRect(
        Color.Black.copy(alpha = 0.45f),
        topLeft = Offset(hook.x - w / 2f + t * 0.12f, bodyTop + t * 0.2f),
        size = Size(w, h),
        cornerRadius = CornerRadius(t * 0.55f),
    )
    drawRoundRect(
        cylinder(hook.x - w / 2f, hook.x + w / 2f),
        topLeft = Offset(hook.x - w / 2f, bodyTop),
        size = Size(w, h),
        cornerRadius = CornerRadius(t * 0.55f),
    )
    drawRoundRect(
        BrassShadow.copy(alpha = 0.7f),
        topLeft = Offset(hook.x - w / 2f, bodyTop),
        size = Size(w, h),
        cornerRadius = CornerRadius(t * 0.55f),
        style = Stroke(t * 0.12f),
    )
    drawLine(BrassSpecular.copy(alpha = 0.55f), Offset(hook.x - w / 2f + t * 0.4f, bodyTop + h * 0.18f), Offset(hook.x + w / 2f - t * 0.4f, bodyTop + h * 0.18f), strokeWidth = t * 0.1f, cap = StrokeCap.Round)
    // Keyhole.
    val key = Offset(hook.x, bodyTop + h * 0.48f)
    drawCircle(Color(0xFF2A1707), radius = t * 0.3f, center = key)
    drawLine(Color(0xFF2A1707), key, Offset(key.x, key.y + t * 0.62f), strokeWidth = t * 0.24f, cap = StrokeCap.Round)
}

private fun angleOf(from: Offset, to: Offset): Float =
    Math.toDegrees(atan2((to.y - from.y).toDouble(), (to.x - from.x).toDouble())).toFloat()

private fun lerp(a: Offset, b: Offset, t: Float) = Offset(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)

private val BrassShadow = Color(0xFF5E3E17)
private val BrassSpecular = Color(0xFFFFF4DC)
private val VelvetShine = Color(0xFFF0507F)
private val VelvetCore = Color(0xFF6B0D2B)

/** Light falls from the upper left: dark rims, a warm body and one bright streak. */
private fun cylinder(left: Float, right: Float) = Brush.horizontalGradient(
    0f to BrassShadow,
    0.18f to Velvet.BrassDark,
    0.34f to Velvet.Brass,
    0.42f to BrassSpecular,
    0.5f to Velvet.BrassLight,
    0.72f to Velvet.BrassDark,
    1f to BrassShadow,
    startX = left,
    endX = right,
)

/** Draws one stanchion and returns where its rope ring is. [ringSide] is 1 for a ring on the right. */
private fun DrawScope.drawStanchion(x: Float, topY: Float, floorY: Float, pw: Float, ringSide: Float): Offset {
    // Soft shadow pooling on the floor.
    drawOval(
        Brush.radialGradient(listOf(Color.Black.copy(alpha = 0.6f), Color.Transparent), center = Offset(x, floorY), radius = pw * 4.6f),
        topLeft = Offset(x - pw * 4.6f, floorY - pw * 1.1f),
        size = Size(pw * 9.2f, pw * 2.2f),
    )

    // Weighted base plate: a short cylinder seen from slightly above.
    val plateRx = pw * 3.1f
    val plateRy = pw * 0.5f
    val plateTop = floorY - pw * 0.75f
    val plateBottom = floorY - pw * 0.35f
    drawRect(cylinder(x - plateRx, x + plateRx), topLeft = Offset(x - plateRx, plateTop), size = Size(plateRx * 2f, plateBottom - plateTop))
    drawOval(cylinder(x - plateRx, x + plateRx), topLeft = Offset(x - plateRx, plateBottom - plateRy), size = Size(plateRx * 2f, plateRy * 2f))
    drawOval(
        Brush.verticalGradient(listOf(Velvet.BrassLight, Velvet.Brass, Velvet.BrassDark), startY = plateTop - plateRy, endY = plateTop + plateRy),
        topLeft = Offset(x - plateRx, plateTop - plateRy),
        size = Size(plateRx * 2f, plateRy * 2f),
    )

    // Dome rising from the plate.
    val domeRx = pw * 1.8f
    val domeH = pw * 1.0f
    drawArc(
        Brush.radialGradient(
            listOf(BrassSpecular, Velvet.BrassLight, Velvet.Brass, Velvet.BrassDark, BrassShadow),
            center = Offset(x - domeRx * 0.35f, plateTop - domeH * 0.75f),
            radius = domeRx * 1.6f,
        ),
        startAngle = 180f, sweepAngle = 180f, useCenter = true,
        topLeft = Offset(x - domeRx, plateTop - domeH),
        size = Size(domeRx * 2f, domeH * 2f),
    )
    val postBottom = plateTop - domeH * 0.9f

    // Collar where the post meets the dome.
    collar(x, postBottom - pw * 0.45f, pw * 1.5f, pw * 0.45f)

    // The polished post.
    val postTop = topY + pw * 0.5f
    drawRect(cylinder(x - pw / 2f, x + pw / 2f), topLeft = Offset(x - pw / 2f, postTop), size = Size(pw, postBottom - pw * 0.45f - postTop))
    // Pink rim light from the neon, on the side facing the rope.
    val rimX = x + ringSide * pw * 0.42f
    drawLine(Velvet.NeonPink.copy(alpha = 0.35f), Offset(rimX, postTop), Offset(rimX, postBottom - pw * 0.6f), strokeWidth = pw * 0.12f)

    // Top collar, neck and ball finial.
    collar(x, topY, pw * 1.7f, pw * 0.6f)
    val neckH = pw * 0.45f
    drawRect(cylinder(x - pw * 0.42f, x + pw * 0.42f), topLeft = Offset(x - pw * 0.42f, topY - neckH), size = Size(pw * 0.84f, neckH))
    val ballR = pw * 0.95f
    val ball = Offset(x, topY - neckH - ballR * 0.9f)
    drawCircle(
        Brush.radialGradient(
            listOf(BrassSpecular, Velvet.BrassLight, Velvet.Brass, Velvet.BrassDark, BrassShadow),
            center = Offset(ball.x - ballR * 0.4f, ball.y - ballR * 0.45f),
            radius = ballR * 1.9f,
        ),
        radius = ballR,
        center = ball,
    )
    drawCircle(Color.White.copy(alpha = 0.75f), radius = ballR * 0.2f, center = Offset(ball.x - ballR * 0.38f, ball.y - ballR * 0.42f))
    drawCircle(Velvet.Brass, radius = ballR * 0.26f, center = Offset(ball.x, ball.y - ballR * 1.05f))

    // Rope ring below the top collar.
    val ring = Offset(x + ringSide * pw * 0.78f, topY + pw * 1.25f)
    drawCircle(Velvet.BrassDark, radius = pw * 0.36f, center = ring, style = Stroke(pw * 0.2f))
    drawCircle(Velvet.BrassLight, radius = pw * 0.36f, center = ring.copy(y = ring.y - pw * 0.04f), style = Stroke(pw * 0.09f))
    return ring.copy(x = ring.x + ringSide * pw * 0.3f, y = ring.y + pw * 0.3f)
}

/** A short brass band around the post, [top] being its upper edge. */
private fun DrawScope.collar(x: Float, top: Float, width: Float, height: Float) {
    drawRoundRect(
        cylinder(x - width / 2f, x + width / 2f),
        topLeft = Offset(x - width / 2f, top),
        size = Size(width, height),
        cornerRadius = CornerRadius(height * 0.35f),
    )
    drawLine(BrassSpecular.copy(alpha = 0.7f), Offset(x - width * 0.4f, top + height * 0.2f), Offset(x + width * 0.4f, top + height * 0.2f), strokeWidth = height * 0.12f)
}

/** The rope: drop shadow, dark velvet body, a lit top, a sheen, a soft twist and a pink rim underneath. */
private fun DrawScope.drawVelvet(rope: Path, t: Float) {
    translate(top = t * 0.45f) { drawPath(rope, Color.Black.copy(alpha = 0.4f), style = Stroke(t * 1.1f, cap = StrokeCap.Round)) }
    drawPath(rope, VelvetCore, style = Stroke(t, cap = StrokeCap.Round))
    drawPath(rope, Velvet.VelvetDeep, style = Stroke(t * 0.82f, cap = StrokeCap.Round))
    translate(top = -t * 0.08f) { drawPath(rope, Velvet.VelvetRed, style = Stroke(t * 0.58f, cap = StrokeCap.Round)) }
    translate(top = -t * 0.16f) { drawPath(rope, VelvetShine.copy(alpha = 0.75f), style = Stroke(t * 0.3f, cap = StrokeCap.Round)) }
    translate(top = -t * 0.24f) { drawPath(rope, Color.White.copy(alpha = 0.22f), style = Stroke(t * 0.1f, cap = StrokeCap.Round)) }
    // Twist: faint bands along the length.
    drawPath(
        rope,
        Color.Black.copy(alpha = 0.14f),
        style = Stroke(t * 0.86f, cap = StrokeCap.Butt, pathEffect = PathEffect.dashPathEffect(floatArrayOf(t * 0.28f, t * 0.62f))),
    )
    translate(top = t * 0.36f) { drawPath(rope, Velvet.NeonPink.copy(alpha = 0.3f), style = Stroke(t * 0.12f, cap = StrokeCap.Round)) }
}

/** Bell-shaped brass snap at a rope end, its mouth facing along [angle] (degrees) into the ring. */
private fun DrawScope.drawSnap(at: Offset, angle: Float, t: Float) {
    rotate(angle, pivot = at) {
        val len = t * 1.25f
        val bell = Path().apply {
            moveTo(at.x - len, at.y - t * 0.36f)
            quadraticTo(at.x - len * 0.35f, at.y - t * 0.42f, at.x - len * 0.05f, at.y - t * 0.62f)
            lineTo(at.x + t * 0.05f, at.y - t * 0.62f)
            lineTo(at.x + t * 0.05f, at.y + t * 0.62f)
            lineTo(at.x - len * 0.05f, at.y + t * 0.62f)
            quadraticTo(at.x - len * 0.35f, at.y + t * 0.42f, at.x - len, at.y + t * 0.36f)
            close()
        }
        drawPath(
            bell,
            Brush.verticalGradient(
                listOf(Velvet.BrassLight, BrassSpecular, Velvet.Brass, Velvet.BrassDark, BrassShadow),
                startY = at.y - t * 0.62f,
                endY = at.y + t * 0.62f,
            ),
        )
        // Lip of the bell and the hook into the ring.
        drawRect(Velvet.BrassDark, topLeft = Offset(at.x - t * 0.02f, at.y - t * 0.64f), size = Size(t * 0.14f, t * 1.28f))
        drawArc(
            Velvet.BrassLight,
            startAngle = -90f, sweepAngle = 180f, useCenter = false,
            topLeft = Offset(at.x - t * 0.05f, at.y - t * 0.28f),
            size = Size(t * 0.56f, t * 0.56f),
            style = Stroke(t * 0.12f, cap = StrokeCap.Round),
        )
        drawLine(Color.White.copy(alpha = 0.5f), Offset(at.x - len * 0.85f, at.y - t * 0.22f), Offset(at.x - len * 0.15f, at.y - t * 0.38f), strokeWidth = t * 0.07f)
    }
}
