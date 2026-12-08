package com.velvetrope.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import com.velvetrope.app.ui.theme.Velvet

/** Night background with a spotlight from above and, optionally, velvet curtains at the edges. */
@Composable
fun SpotlightBackdrop(
    modifier: Modifier = Modifier,
    curtains: Boolean = true,
    glow: Color = Velvet.VelvetRed,
    content: @Composable BoxScope.() -> Unit,
) {
    Box(modifier.fillMaxSize().background(Velvet.Night)) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(
                Brush.radialGradient(
                    colors = listOf(glow.copy(alpha = 0.42f), glow.copy(alpha = 0.10f), Color.Transparent),
                    center = Offset(size.width / 2f, -size.height * 0.05f),
                    radius = size.height * 0.75f,
                ),
            )
            drawRect(
                Brush.radialGradient(
                    colors = listOf(Velvet.Brass.copy(alpha = 0.10f), Color.Transparent),
                    center = Offset(size.width / 2f, size.height * 1.05f),
                    radius = size.width * 0.9f,
                ),
            )
            if (curtains) {
                val w = size.width * 0.15f
                val folds = buildList {
                    repeat(4) {
                        add(Velvet.VelvetDeep.copy(alpha = 0.9f))
                        add(Color(0xFF3A0618))
                    }
                }
                for (left in listOf(true, false)) {
                    val x0 = if (left) 0f else size.width - w
                    drawRect(
                        brush = Brush.horizontalGradient(folds, startX = x0, endX = x0 + w),
                        topLeft = Offset(x0, 0f),
                        size = Size(w, size.height),
                    )
                    val fade = if (left) listOf(Color.Transparent, Velvet.Night.copy(alpha = 0.75f))
                    else listOf(Velvet.Night.copy(alpha = 0.75f), Color.Transparent)
                    drawRect(
                        brush = Brush.horizontalGradient(fade, startX = x0, endX = x0 + w),
                        topLeft = Offset(x0, 0f),
                        size = Size(w, size.height),
                    )
                }
                drawRect(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.55f), Color.Transparent), endY = size.height * 0.12f))
            }
        }
        content()
    }
}
