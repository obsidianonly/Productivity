package com.velvetrope.app.ui.tab

import com.velvetrope.app.ui.components.Morphs
import com.velvetrope.app.ui.components.morph
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.EmptyState
import com.velvetrope.app.ui.components.Quiet
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.components.quietLine
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.DmSans
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.AppLedger
import com.velvetrope.core.DayTally
import com.velvetrope.core.Persona
import com.velvetrope.core.TimeLedger
import com.velvetrope.core.TimeText
import com.velvetrope.core.WeeklyGoal
import java.time.LocalDate
import java.time.format.TextStyle as DateStyle
import java.util.Locale
import kotlin.math.ceil

private val Mono = FontFamily.Monospace

/** "The Tab": a club bar receipt of the week's time spent and time handed back. */
@Composable
fun TheTabScreen(
    ledger: TimeLedger?,
    persona: Persona,
    weekLabel: String,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    onGoal: (Int?) -> Unit,
    onBack: () -> Unit,
) {
    SpotlightBackdrop(curtains = false, glow = TabInk.Saved) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
        ) {
            TopBar("The tab", onBack)
            Spacer(Modifier.height(14.dp))
            Receipt {
                Text("BOUNCER", fontFamily = Anton, fontSize = 15.sp, letterSpacing = 5.sp, color = Velvet.Brass, modifier = Modifier.align(Alignment.CenterHorizontally))
                Text(weekLabel.uppercase(), fontFamily = Mono, fontSize = 12.sp, color = Velvet.TextDim, modifier = Modifier.align(Alignment.CenterHorizontally))
                Perforation()
                if (ledger == null || !ledger.hasData) {
                    EmptyState(persona, "The tab is empty", quietLine(persona, Quiet.TAB))
                } else {
                    TabBody(ledger, appLabel, appIcon)
                }
            }
            Spacer(Modifier.height(18.dp))
            if (ledger != null) GoalPicker(ledger, onGoal)
            Spacer(Modifier.height(14.dp))
            Text(
                "How it's counted: walking away is worth one usual visit to that app, measured from your phone's own usage " +
                    "before the Bouncer. Leaving on time is worth the part of a usual visit you didn't use. Breaking a promise is worth nothing. " +
                    "Overlaps count once. These are estimates, rounded down, and never leave your phone.",
                style = MaterialTheme.typography.bodySmall,
                color = Velvet.TextFaint,
            )
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun ColumnScope.TabBody(ledger: TimeLedger, appLabel: (String) -> String, appIcon: (String) -> ImageBitmap?) {
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        HeroFigure(approx(ledger.savedWeek), TabInk.Saved, 44.sp)
        Text("BACK THIS WEEK", style = MaterialTheme.typography.labelMedium, color = Velvet.TextDim, letterSpacing = 2.sp)
        if (ledger.savedPerDay > 0) {
            Spacer(Modifier.height(4.dp))
            Text("≈ ${TimeText.perYear(ledger.savedPerDay)} at this pace", style = MaterialTheme.typography.bodyMedium, color = Velvet.Text)
        }
    }
    Spacer(Modifier.height(18.dp))
    WeekChart(ledger.week, ledger.today)
    Perforation()
    Text("BY THE DOOR", fontFamily = Mono, fontSize = 12.sp, color = Velvet.Brass, letterSpacing = 1.sp)
    Spacer(Modifier.height(10.dp))
    ledger.apps.forEachIndexed { i, app ->
        if (i > 0) Spacer(Modifier.height(14.dp))
        AppLine(app, appLabel(app.app), appIcon(app.app))
    }
    Perforation()
    TotalLine("USED THIS WEEK", TimeText.short(ledger.usedWeek))
    TotalLine("USED TODAY", TimeText.short(ledger.usedToday))
    TotalLine("TIME BACK", approx(ledger.savedWeek), TabInk.Saved, bold = true)
    TotalLine("AT THIS PACE", if (ledger.savedPerDay > 0) "≈ " + TimeText.perYear(ledger.savedPerDay).uppercase() else "—")
    Spacer(Modifier.height(12.dp))
    Text("THANK YOU FOR LEAVING", fontFamily = Mono, fontSize = 11.sp, color = Velvet.TextFaint, letterSpacing = 2.sp, modifier = Modifier.align(Alignment.CenterHorizontally))
}

@Composable
private fun AppLine(app: AppLedger, label: String, icon: ImageBitmap?) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        AppIcon(icon, label, 34.dp)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.titleSmall, color = Velvet.Text)
            Text(
                "${TimeText.short(app.usedToday)} today · ${TimeText.short(app.usedWeek)} this week",
                fontFamily = Mono, fontSize = 11.sp, color = Velvet.TextDim,
            )
            Text(
                buildString {
                    append(if (app.walkAways == 1) "1 walk-away" else "${app.walkAways} walk-aways")
                    append(" · ~${app.typicalMinutes} min a visit before")
                },
                fontFamily = Mono, fontSize = 11.sp, color = Velvet.TextFaint,
            )
        }
        Column(horizontalAlignment = Alignment.End) {
            Text(approx(app.savedWeek), fontFamily = Mono, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Velvet.Text)
            Text("back", fontFamily = Mono, fontSize = 10.sp, color = Velvet.TextFaint)
        }
    }
}

@Composable
private fun TotalLine(label: String, value: String, accent: Color = Velvet.Text, bold: Boolean = false) {
    Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, fontFamily = Mono, fontSize = 13.sp, color = Velvet.TextDim)
        // Dotted leader, like a printed bill.
        Canvas(Modifier.weight(1f).height(10.dp).padding(horizontal = 6.dp)) {
            drawLine(
                Velvet.Outline,
                Offset(0f, size.height * 0.7f),
                Offset(size.width, size.height * 0.7f),
                strokeWidth = 1.5.dp.toPx(),
                pathEffect = PathEffect.dashPathEffect(floatArrayOf(1.5.dp.toPx(), 4.dp.toPx())),
            )
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (accent != Velvet.Text) {
                Box(Modifier.size(8.dp).clip(RoundedCornerShape(2.dp)).background(accent))
                Spacer(Modifier.width(6.dp))
            }
            Text(value, fontFamily = Mono, fontSize = 13.sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal, color = Velvet.Text)
        }
    }
}

/**
 * Monday to Sunday, a pair of bars a day: time used (pink) beside time back (mint). Tap a day to read
 * its numbers; the per-app lines and totals below carry the same figures as text.
 */
@Composable
fun WeekChart(week: List<DayTally>, today: LocalDate, initial: Int? = null) {
    val todayIndex = week.indexOfFirst { it.date == today }.coerceAtLeast(0)
    var selected by remember(week) { mutableIntStateOf(initial ?: todayIndex) }
    val measurer = rememberTextMeasurer()
    val day = week.getOrNull(selected)
    Column(Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            LegendKey(TabInk.Used, "Used")
            Spacer(Modifier.width(14.dp))
            LegendKey(TabInk.Saved, "Time back ≈")
        }
        Spacer(Modifier.height(8.dp))
        Text(
            when {
                day == null -> ""
                day.date.isAfter(today) -> day.date.dayOfWeek.getDisplayName(DateStyle.FULL, Locale.US) + " · still to come"
                else -> day.date.dayOfWeek.getDisplayName(DateStyle.FULL, Locale.US) +
                    " · used ${TimeText.short(day.usedMillis)} · back ${approx(day.savedMillis)}"
            },
            fontFamily = Mono,
            fontSize = 12.sp,
            color = Velvet.Text,
        )
        Spacer(Modifier.height(10.dp))
        val top = week.maxOfOrNull { maxOf(it.usedMillis, it.savedMillis) } ?: 0L
        val hours = ceil(top / 3_600_000.0).toLong().coerceAtLeast(1)
        val scaleTop = hours * 3_600_000L
        val labelStyle = TextStyle(fontFamily = DmSans, fontSize = 10.sp, color = Velvet.TextFaint)
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(132.dp)
                .pointerInput(week) {
                    detectTapGestures { p -> selected = (p.x / (size.width / 7f)).toInt().coerceIn(0, 6) }
                },
        ) {
            val chartTop = 14.dp.toPx()
            val plotH = size.height - chartTop
            val slot = size.width / 7f
            // Selected day sits on a faint panel.
            drawRoundRect(
                Velvet.Surface2.copy(alpha = 0.7f),
                topLeft = Offset(slot * selected + 2.dp.toPx(), 0f),
                size = Size(slot - 4.dp.toPx(), size.height),
                cornerRadius = CornerRadius(8.dp.toPx()),
            )
            // One recessive gridline at the top of the scale.
            drawLine(Velvet.Outline.copy(alpha = 0.6f), Offset(0f, chartTop), Offset(size.width, chartTop), strokeWidth = 1.dp.toPx())
            drawText(measurer, "${hours}h", topLeft = Offset(0f, 0f), style = labelStyle)
            val bar = minOf(slot * 0.26f, 14.dp.toPx())
            val gap = 2.dp.toPx()
            week.forEachIndexed { i, d ->
                if (d.date.isAfter(today)) return@forEachIndexed
                val pairLeft = slot * i + (slot - (bar * 2 + gap)) / 2f
                listOf(d.usedMillis to TabInk.Used, d.savedMillis to TabInk.Saved).forEachIndexed { j, (value, color) ->
                    if (value <= 0) return@forEachIndexed
                    val h = (plotH * value / scaleTop).coerceAtLeast(3.dp.toPx())
                    topRoundedBar(pairLeft + j * (bar + gap), size.height - h, bar, h, color, 4.dp.toPx())
                }
            }
            drawLine(Velvet.Outline, Offset(0f, size.height), Offset(size.width, size.height), strokeWidth = 1.dp.toPx())
        }
        Spacer(Modifier.height(6.dp))
        DayInitials(today, week.map { it.date }, Velvet.TextDim, 12.sp, selected)
    }
}

@Composable
private fun LegendKey(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(10.dp).clip(RoundedCornerShape(3.dp)).background(color))
        Spacer(Modifier.width(6.dp))
        Text(label, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
    }
}

/** Pick a weekly time-back goal, or none. */
@Composable
private fun GoalPicker(ledger: TimeLedger, onGoal: (Int?) -> Unit) {
    val shape = RoundedCornerShape(24.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Velvet.Surface)
            .border(1.dp, Velvet.Outline, shape)
            .padding(18.dp),
    ) {
        Text("WEEKLY GOAL", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
        Spacer(Modifier.height(4.dp))
        Text("How much time do you want back each week? The bouncer will throw you a party when you get there.", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            GoalChip("Off", ledger.goalMinutes == null, Modifier.weight(1f)) { onGoal(null) }
            WeeklyGoal.OPTIONS.forEach { m ->
                GoalChip(TimeText.short(m * 60_000L), ledger.goalMinutes == m, Modifier.weight(1f)) { onGoal(m) }
            }
        }
        if (ledger.goalMinutes != null) GoalLine(ledger, Modifier.padding(top = 14.dp))
    }
}

@Composable
private fun GoalChip(text: String, on: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val shape = RoundedCornerShape(50)
    Box(
        modifier
            .clip(shape)
            .background(if (on) TabInk.Saved else Color.Transparent)
            .border(1.5.dp, if (on) TabInk.Saved else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, style = MaterialTheme.typography.labelLarge, color = if (on) Velvet.Night else Velvet.Text, textAlign = TextAlign.Center)
    }
}

/** A dashed tear line across the receipt. */
@Composable
private fun Perforation() {
    Canvas(Modifier.fillMaxWidth().padding(vertical = 14.dp).height(2.dp)) {
        drawLine(
            Velvet.Outline,
            Offset(0f, size.height / 2f),
            Offset(size.width, size.height / 2f),
            strokeWidth = 1.5.dp.toPx(),
            pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 5.dp.toPx())),
        )
    }
}

/** The paper: a dark bill with a saw-tooth top and bottom edge. */
@Composable
private fun Receipt(content: @Composable ColumnScope.() -> Unit) {
    val shape = ReceiptShape(10.dp)
    Column(
        Modifier
            .morph(Morphs.TIME_BACK)
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Color(0xFF1E1628), Color(0xFF150F1D))))
            .padding(horizontal = 18.dp, vertical = 26.dp),
        content = content,
    )
}

private class ReceiptShape(private val tooth: Dp) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val t = with(density) { tooth.toPx() }
        val count = (size.width / t).toInt().coerceAtLeast(1)
        val w = size.width / count
        val h = t * 0.5f
        val path = Path().apply {
            moveTo(0f, h)
            for (i in 0 until count) {
                lineTo(w * i + w / 2f, 0f)
                lineTo(w * (i + 1), h)
            }
            lineTo(size.width, size.height - h)
            for (i in count - 1 downTo 0) {
                lineTo(w * i + w / 2f, size.height)
                lineTo(w * i, size.height - h)
            }
            close()
        }
        return Outline.Generic(path)
    }
}
