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
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import com.velvetrope.app.ui.theme.Velvet

/**
 * Two brass stanchions with a velvet rope between them.
 * When [open] turns true the rope unhooks from the right post and swings down.
 */
@Composable
fun VelvetRope(open: Boolean, modifier: Modifier = Modifier) {
    val progress by animateFloatAsState(
        targetValue = if (open) 1f else 0f,
        animationSpec = spring(dampingRatio = 0.42f, stiffness = Spring.StiffnessVeryLow),
        label = "rope",
    )
    Canvas(modifier) {
        val postW = size.width * 0.035f
        val ballR = postW * 1.25f
        val topY = size.height * 0.22f
        val baseY = size.height * 0.92f
        val leftX = size.width * 0.12f
        val rightX = size.width * 0.88f

        drawStanchion(leftX, topY, baseY, postW, ballR)
        drawStanchion(rightX, topY, baseY, postW, ballR)

        val hookY = topY + ballR * 2.4f
        val start = Offset(leftX + postW * 0.6f, hookY)
        val closedEnd = Offset(rightX - postW * 0.6f, hookY)
        val ropeLen = closedEnd.x - start.x
        // Hanging straight down from the left hook (shortened so it doesn't hit the floor)
        val openEnd = Offset(start.x + ropeLen * 0.06f, (hookY + ropeLen * 0.62f).coerceAtMost(baseY - ballR))
        val end = lerp(closedEnd, openEnd, progress)
        val sag = (size.height * 0.30f) * (1f - progress) + size.height * 0.04f * progress
        val control = Offset((start.x + end.x) / 2f + ropeLen * 0.05f * progress, (start.y + end.y) / 2f + sag)

        val rope = Path().apply {
            moveTo(start.x, start.y)
            quadraticTo(control.x, control.y, end.x, end.y)
        }
        val thickness = size.height * 0.075f
        // Shadow
        drawPath(rope, Color.Black.copy(alpha = 0.45f), style = Stroke(thickness * 1.25f, cap = StrokeCap.Round))
        // Velvet body
        drawPath(
            rope,
            Brush.verticalGradient(listOf(Velvet.NeonPink, Velvet.VelvetRed, Velvet.VelvetDeep), startY = hookY - thickness, endY = hookY + sag),
            style = Stroke(thickness, cap = StrokeCap.Round),
        )
        // Sheen
        drawPath(rope, Color.White.copy(alpha = 0.18f), style = Stroke(thickness * 0.22f, cap = StrokeCap.Round))
        // Brass clips at both ends
        drawCircle(Velvet.BrassLight, radius = thickness * 0.55f, center = start)
        drawCircle(Velvet.BrassLight, radius = thickness * 0.55f, center = end)
    }
}

private fun lerp(a: Offset, b: Offset, t: Float) = Offset(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)

private fun DrawScope.drawStanchion(x: Float, topY: Float, baseY: Float, postW: Float, ballR: Float) {
    val brass = Brush.horizontalGradient(
        listOf(Velvet.BrassDark, Velvet.BrassLight, Velvet.Brass, Velvet.BrassDark),
        startX = x - postW, endX = x + postW,
    )
    // Floor shadow
    drawOval(Color.Black.copy(alpha = 0.5f), topLeft = Offset(x - postW * 4.2f, baseY - postW * 0.4f), size = Size(postW * 8.4f, postW * 1.6f))
    // Base
    drawRoundRect(brass, topLeft = Offset(x - postW * 3f, baseY - postW * 1.1f), size = Size(postW * 6f, postW * 1.3f), cornerRadius = CornerRadius(postW))
    // Post
    drawRoundRect(brass, topLeft = Offset(x - postW / 2f, topY + ballR), size = Size(postW, baseY - topY - ballR), cornerRadius = CornerRadius(postW / 2f))
    // Ball
    drawCircle(
        Brush.radialGradient(listOf(Velvet.BrassLight, Velvet.Brass, Velvet.BrassDark), center = Offset(x - ballR * 0.35f, topY - ballR * 0.35f), radius = ballR * 1.6f),
        radius = ballR,
        center = Offset(x, topY),
    )
}
