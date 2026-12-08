package com.velvetrope.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.velvetrope.app.ui.theme.Velvet
import kotlinx.coroutines.delay

/** Bubble with a little tail at the top, pointing back at the bouncer (top-left, or centred). */
private class BubbleShape(private val centered: Boolean) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val tail = with(density) { 9.dp.toPx() }
        val r = with(density) { 18.dp.toPx() }
        val x = if (centered) size.width / 2f - tail * 1.1f else with(density) { 26.dp.toPx() }
        val path = Path().apply {
            addRoundRect(RoundRect(0f, tail, size.width, size.height, CornerRadius(r, r)))
            moveTo(x, tail + 1f)
            lineTo(x + tail * 1.1f, 0f)
            lineTo(x + tail * 2.2f, tail + 1f)
            close()
        }
        return Outline.Generic(path)
    }

    override fun equals(other: Any?) = other is BubbleShape && other.centered == centered
    override fun hashCode() = centered.hashCode()
}

/**
 * What the bouncer says. With [typewriter] on, the text types itself out; the full text is always laid out
 * so the bubble never jumps in size.
 */
@Composable
fun SpeechBubble(
    text: String,
    modifier: Modifier = Modifier,
    typewriter: Boolean = true,
    accent: Color = Velvet.NeonPink,
    tailCentered: Boolean = false,
    textAlign: TextAlign? = null,
) {
    val shape = remember(tailCentered) { BubbleShape(tailCentered) }
    var shown by remember(text) { mutableIntStateOf(if (typewriter) 0 else text.length) }
    if (typewriter) {
        LaunchedEffect(text) {
            while (shown < text.length) {
                delay(if (text[shown] in ".,!?…") 90 else 22)
                shown++
            }
        }
    }
    val styled = buildAnnotatedString {
        append(text.substring(0, shown))
        withStyle(SpanStyle(color = Color.Transparent)) { append(text.substring(shown)) }
    }
    Text(
        styled,
        style = MaterialTheme.typography.bodyLarge,
        color = Velvet.Text,
        textAlign = textAlign,
        modifier = modifier
            .background(Brush.verticalGradient(listOf(Velvet.Surface2, Velvet.Surface)), shape)
            .border(1.dp, Brush.linearGradient(listOf(accent.copy(alpha = 0.7f), Velvet.Outline)), shape)
            .padding(start = 18.dp, end = 18.dp, top = 21.dp, bottom = 14.dp),
    )
}
