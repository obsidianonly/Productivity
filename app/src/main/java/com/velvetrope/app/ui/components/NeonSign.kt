package com.velvetrope.app.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet

/** Glowing neon text with an occasional flicker, like a sign over a club door. */
@Composable
fun NeonSign(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = Velvet.NeonPink,
    fontSize: TextUnit = 40.sp,
    flicker: Boolean = true,
    textAlign: TextAlign = TextAlign.Center,
) {
    val alpha = if (flicker) {
        val transition = rememberInfiniteTransition(label = "neon")
        val a by transition.animateFloat(
            initialValue = 1f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(
                keyframes {
                    durationMillis = 5200
                    1f at 0
                    1f at 3900
                    0.45f at 3960 using LinearEasing
                    1f at 4040
                    0.7f at 4120
                    1f at 4200
                },
            ),
            label = "flicker",
        )
        a
    } else 1f

    val base = TextStyle(fontFamily = Anton, fontSize = fontSize, letterSpacing = 0.08.em, textAlign = textAlign)
    val align = when (textAlign) {
        TextAlign.Start, TextAlign.Left -> Alignment.CenterStart
        TextAlign.End, TextAlign.Right -> Alignment.CenterEnd
        else -> Alignment.Center
    }
    Box(modifier.alpha(alpha), contentAlignment = align) {
        // Wide halo
        Text(text, style = base.copy(color = color.copy(alpha = 0.55f), shadow = Shadow(color, Offset.Zero, blurRadius = 48f)))
        // Tube glow
        Text(text, style = base.copy(color = color, shadow = Shadow(color, Offset.Zero, blurRadius = 18f)))
        // Hot white core
        Text(text, style = base.copy(color = Color.White.copy(alpha = 0.85f), shadow = Shadow(color.copy(alpha = 0.9f), Offset.Zero, blurRadius = 6f)))
    }
}
