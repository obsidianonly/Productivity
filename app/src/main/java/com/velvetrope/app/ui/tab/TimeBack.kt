package com.velvetrope.app.ui.tab

import com.velvetrope.app.ui.components.Morphs
import com.velvetrope.app.ui.components.morph
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.GlowMeter
import com.velvetrope.app.ui.theme.DmSans
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DayTally
import com.velvetrope.core.TimeLedger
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

/** Home card: time back this week, the yearly pace, a 7-day spark and the goal. */
@Composable
fun TimeBackCard(ledger: TimeLedger?, onOpen: () -> Unit, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(24.dp)
    Column(
        modifier
            .morph(Morphs.TIME_BACK)
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Color(0xFF10241F), Velvet.Surface)))
            .border(1.dp, TabInk.Saved.copy(alpha = 0.45f), shape)
            .clickable(onClick = onOpen)
            .padding(20.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("TIME BACK", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass, modifier = Modifier.weight(1f))
            Text("THE TAB", style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim)
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(18.dp))
        }
        Spacer(Modifier.height(10.dp))
        when {
            ledger == null -> Text("Adding up the tab…", style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim)
            !ledger.hasData -> Text(
                "Walk away from the door once and the tab starts counting the time you get back.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.TextDim,
            )
            else -> {
                Row(verticalAlignment = Alignment.Bottom) {
                    Column(Modifier.weight(1f)) {
                        HeroFigure(approx(ledger.savedWeek), TabInk.Saved)
                        Text("back this week", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
                    }
                    MiniBars(ledger.week, ledger.today, Modifier.width(118.dp).height(52.dp))
                }
                Spacer(Modifier.height(10.dp))
                Text(
                    if (ledger.savedPerDay > 0) "≈ ${TimeText.perYear(ledger.savedPerDay)} at this pace" else "Your pace shows up after the first walk-away.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Velvet.Text,
                    fontWeight = FontWeight.Medium,
                )
                GoalLine(ledger, Modifier.padding(top = 12.dp))
            }
        }
    }
}

/** Progress towards the weekly goal, if one is set. */
@Composable
fun GoalLine(ledger: TimeLedger, modifier: Modifier = Modifier) {
    val goal = ledger.goalMinutes ?: return
    val progress = ledger.goalProgress ?: 0f
    Column(modifier.fillMaxWidth()) {
        GlowMeter(progress, TabInk.Saved, track = Color.Black.copy(alpha = 0.35f))
        Spacer(Modifier.height(6.dp))
        Text(
            if (ledger.goalReached) "Goal met: ${TimeText.short(goal * 60_000L)} back this week"
            else "${approx(ledger.savedWeek)} of your ${TimeText.short(goal * 60_000L)} goal",
            style = MaterialTheme.typography.bodySmall,
            color = Velvet.TextDim,
        )
    }
}

/** Seven small bars of time back, Monday to Sunday; today is full strength. */
@Composable
fun MiniBars(week: List<DayTally>, today: LocalDate, modifier: Modifier = Modifier) {
    Column(modifier) {
        Canvas(Modifier.fillMaxWidth().weight(1f)) {
            val max = week.maxOfOrNull { it.savedMillis }?.coerceAtLeast(1) ?: 1
            val slot = size.width / 7f
            val bar = minOf(slot * 0.56f, 10.dp.toPx())
            drawLine(Velvet.Outline, Offset(0f, size.height), Offset(size.width, size.height), strokeWidth = 1.dp.toPx())
            week.forEachIndexed { i, d ->
                if (d.savedMillis <= 0) return@forEachIndexed
                val h = (size.height * d.savedMillis / max).coerceAtLeast(3.dp.toPx())
                val left = slot * i + (slot - bar) / 2f
                topRoundedBar(left, size.height - h, bar, h, TabInk.Saved.copy(alpha = if (d.date == today) 1f else 0.6f), 3.dp.toPx())
            }
        }
        Spacer(Modifier.height(3.dp))
        DayInitials(today, week.map { it.date }, Velvet.TextFaint, 9.sp)
    }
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
