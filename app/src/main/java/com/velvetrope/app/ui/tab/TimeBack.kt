package com.velvetrope.app.ui.tab

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.DmSans
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.TimeText
import java.time.LocalDate

/**
 * The two chart inks. Checked with the dataviz validator against both dark surfaces:
 * inside the dark lightness band, and far enough apart for red-green colour blindness.
 */
object TabInk {
    val Used = Color(0xFFD81B6A)
    val Saved = Color(0xFF26B59A)
}

/** "≈ 2h 10m"; a plain "0m" when nothing is saved yet, since there's nothing to estimate. */
fun approx(millis: Long): String = if (millis <= 0) "0m" else "≈ " + TimeText.short(millis)

/** Big figure in the body face (display faces are for signs, not numbers), with a soft glow. */
@Composable
fun HeroFigure(text: String, glow: Color, size: TextUnit = 40.sp) {
    Text(
        text,
        style = TextStyle(
            fontFamily = DmSans,
            fontWeight = FontWeight.Bold,
            fontSize = size,
            lineHeight = size * 1.1f,
            shadow = Shadow(glow.copy(alpha = 0.7f), Offset.Zero, 24f),
        ),
        color = Velvet.Text,
    )
}

/** M T W T F S S under a chart, today in brass. */
@Composable
fun DayInitials(today: LocalDate, dates: List<LocalDate>, color: Color, size: TextUnit, selected: Int? = null) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
        dates.forEachIndexed { i, d ->
            Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                Text(
                    d.dayOfWeek.name.take(1),
                    fontFamily = DmSans,
                    fontSize = size,
                    fontWeight = if (d == today || i == selected) FontWeight.Bold else FontWeight.Normal,
                    color = when {
                        i == selected -> Velvet.Text
                        d == today -> Velvet.Brass
                        d.isAfter(today) -> color.copy(alpha = 0.5f)
                        else -> color
                    },
                )
            }
        }
    }
}

/** A bar anchored to the baseline with only its data end rounded. */
fun DrawScope.topRoundedBar(left: Float, top: Float, width: Float, height: Float, color: Color, radius: Float) {
    val r = minOf(radius, width / 2f, height)
    val path = Path().apply {
        addRoundRect(
            RoundRect(
                left = left, top = top, right = left + width, bottom = top + height,
                topLeftCornerRadius = CornerRadius(r), topRightCornerRadius = CornerRadius(r),
                bottomLeftCornerRadius = CornerRadius.Zero, bottomRightCornerRadius = CornerRadius.Zero,
            ),
        )
    }
    drawPath(path, color)
}
