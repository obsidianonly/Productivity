package com.velvetrope.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.graphicsLayer
import com.velvetrope.app.ui.theme.Velvet
import kotlinx.coroutines.delay

private val VelvetShadow = Color(0xFF2A0412)
private val VelvetShine = Color(0xFFE0457A)

/** Opening night: the curtains part once when the app starts, then get out of the way. */
@Composable
fun CurtainReveal(onDone: () -> Unit) {
    val open = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(120)
        open.animateTo(1f, tween(1250, easing = CubicBezierEasing(0.55f, 0f, 0.2f, 1f)))
        onDone()
    }
    Curtains(
        open.value,
        Modifier.fillMaxSize().graphicsLayer { alpha = ((1f - open.value) / 0.2f).coerceIn(0f, 1f) },
    )
}

/** Stage curtains, [open] of the way apart: 0 closed, 1 gathered at the edges. */
@Composable
fun Curtains(open: Float, modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val p = open.coerceIn(0f, 1f)
        val half = size.width / 2f
        // Each side bunches up towards its edge, so the folds get tighter as it opens.
        val w = half * (1f - 0.88f * p) + 1f
        drawPanel(x0 = 0f, w = w, innerOnRight = true)
        drawPanel(x0 = size.width - w, w = w, innerOnRight = false)
        drawValance(lift = p)
    }
}

private fun DrawScope.drawPanel(x0: Float, w: Float, innerOnRight: Boolean) {
    val folds = buildList {
        repeat(7) {
            add(VelvetShadow)
            add(Velvet.VelvetDeep)
            add(Velvet.VelvetRed)
            add(Velvet.VelvetDeep)
        }
        add(VelvetShadow)
    }
    drawRect(Brush.horizontalGradient(folds, startX = x0, endX = x0 + w), Offset(x0, 0f), Size(w, size.height))
    // Light from above, floor in shadow.
    drawRect(
        Brush.verticalGradient(
            0f to Color.Black.copy(alpha = 0.45f),
            0.25f to Color.Transparent,
            0.75f to Color.Transparent,
            1f to Color.Black.copy(alpha = 0.55f),
        ),
        Offset(x0, 0f),
        Size(w, size.height),
    )
    // A sheen along the leading edge and a shadow cast onto the stage beyond it.
    val edge = if (innerOnRight) x0 + w else x0
    val sheen = minOf(w * 0.08f, 18f)
    drawRect(
        Brush.horizontalGradient(
            if (innerOnRight) listOf(Color.Transparent, VelvetShine.copy(alpha = 0.55f)) else listOf(VelvetShine.copy(alpha = 0.55f), Color.Transparent),
            startX = if (innerOnRight) edge - sheen else edge,
            endX = if (innerOnRight) edge else edge + sheen,
        ),
        Offset(if (innerOnRight) edge - sheen else edge, 0f),
        Size(sheen, size.height),
    )
    val cast = 60f
    drawRect(
        Brush.horizontalGradient(
            if (innerOnRight) listOf(Color.Black.copy(alpha = 0.5f), Color.Transparent) else listOf(Color.Transparent, Color.Black.copy(alpha = 0.5f)),
            startX = if (innerOnRight) edge else edge - cast,
            endX = if (innerOnRight) edge + cast else edge,
        ),
        Offset(if (innerOnRight) edge else edge - cast, 0f),
        Size(cast, size.height),
    )
}

/** The pelmet across the top, with a brass fringe; it rises away as the curtains open. */
private fun DrawScope.drawValance(lift: Float) {
    val h = size.height * 0.085f
    val top = -h * 1.3f * lift
    val scallops = 9
    val r = size.width / scallops / 2f
    drawRect(Brush.verticalGradient(listOf(VelvetShadow, Velvet.VelvetDeep), startY = top, endY = top + h), Offset(0f, top), Size(size.width, h))
    for (i in 0 until scallops) {
        val cx = r + i * 2 * r
        drawCircle(Velvet.VelvetDeep, radius = r, center = Offset(cx, top + h))
        drawCircle(Velvet.VelvetRed.copy(alpha = 0.35f), radius = r * 0.55f, center = Offset(cx, top + h + r * 0.15f))
        drawCircle(Velvet.Brass, radius = r * 0.14f, center = Offset(cx, top + h + r * 0.95f))
    }
    drawRect(Velvet.Brass, Offset(0f, top + h - 3f), Size(size.width, 3f))
}
