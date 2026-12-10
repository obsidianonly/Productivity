package com.velvetrope.app.ui.tab

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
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
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.EmptyState
import com.velvetrope.app.ui.components.Quiet
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.quietLine
import com.velvetrope.app.ui.research.ResearchSlip
import com.velvetrope.app.ui.research.Study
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

/** "The Tab": a short club receipt of the week's time used and time handed back. */
@Composable
fun TheTabScreen(
    ledger: TimeLedger?,
    persona: Persona,
    /** "Week of Dec 7" */
    weekLabel: String,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    onGoal: (Int?) -> Unit,
    onResearch: () -> Unit = {},
    goalOpen: Boolean = false,
    methodOpen: Boolean = false,
    selectedDay: Int? = null,
) {
    var goals by rememberSaveable { mutableStateOf(goalOpen) }
    var method by rememberSaveable { mutableStateOf(methodOpen) }
    SpotlightBackdrop(curtains = false, glow = TabInk.Saved) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
        ) {
            Spacer(Modifier.height(6.dp))
            Receipt {
                Text(
                    "THE TAB · " + weekLabel.uppercase(),
                    fontFamily = Mono,
                    fontSize = 12.sp,
                    letterSpacing = 2.sp,
                    color = Velvet.Brass,
                    modifier = Modifier.align(Alignment.CenterHorizontally),
                )
                Perforation()
                if (ledger == null || !ledger.hasData) {
                    EmptyState(persona, "The tab is empty", quietLine(persona, Quiet.TAB))
                } else {
                    TabBody(ledger, appLabel, appIcon, selectedDay)
                }
            }
            if (ledger != null) {
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SmallPill(
                        ledger.goalMinutes?.let { "Goal: " + TimeText.short(it * 60_000L) } ?: "Set a goal",
                        Icons.Outlined.Edit,
                        goals,
                    ) { goals = !goals }
                    SmallPill("How it's counted", Icons.Outlined.Info, method) { method = !method }
                }
                AnimatedVisibility(goals) {
                    Row(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        GoalChip("Off", ledger.goalMinutes == null, Modifier.weight(1f)) { onGoal(null) }
                        WeeklyGoal.OPTIONS.forEach { m ->
                            GoalChip(TimeText.short(m * 60_000L), ledger.goalMinutes == m, Modifier.weight(1f)) { onGoal(m) }
                        }
                    }
                }
                AnimatedVisibility(method) {
                    Text(
                        "A walk-away is worth one usual visit to that app, measured from your phone's usage before the Bouncer. " +
                            "Leaving on time is worth the part of a visit you didn't use; a broken promise is worth nothing. " +
                            "Estimates, rounded down. They never leave your phone.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Velvet.TextDim,
                        modifier = Modifier.padding(top = 12.dp),
                    )
                }
            }
            Spacer(Modifier.height(16.dp))
            ResearchSlip(Study.GUESSES, onClick = onResearch)
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun ColumnScope.TabBody(ledger: TimeLedger, appLabel: (String) -> String, appIcon: (String) -> ImageBitmap?, selectedDay: Int?) {
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        HeroRing(ledger, Modifier.size(188.dp))
        if (ledger.savedPerDay > 0) {
            Spacer(Modifier.height(6.dp))
            Text("≈ " + TimeText.perYear(ledger.savedPerDay), style = MaterialTheme.typography.bodyMedium, color = Velvet.Text, fontWeight = FontWeight.Medium)
        }
    }
    Spacer(Modifier.height(18.dp))
    WeekChart(ledger.week, ledger.today, selectedDay)
    if (ledger.apps.isNotEmpty()) {
        Perforation()
        val top = ledger.apps.maxOf { it.usedWeek + it.savedWeek }.coerceAtLeast(1)
        ledger.apps.forEachIndexed { i, app ->
            if (i > 0) Spacer(Modifier.height(12.dp))
            AppRow(app, appLabel(app.app), appIcon(app.app), top)
        }
    }
    Perforation()
    TotalLine("USED", TimeText.short(ledger.usedWeek), TabInk.Used)
    TotalLine("BACK", approx(ledger.savedWeek), TabInk.Saved, bold = true)
}

/** The week's time back in the middle of a ring that fills towards the goal (a plain ring with no goal). */
@Composable
private fun HeroRing(ledger: TimeLedger, modifier: Modifier) {
    val progress = ledger.goalProgress
    Box(modifier, contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = 10.dp.toPx()
            val inset = stroke + 4.dp.toPx()
            val arc = Size(size.width - inset * 2, size.height - inset * 2)
            val topLeft = Offset(inset, inset)
            drawCircle(Brush.radialGradient(listOf(TabInk.Saved.copy(alpha = 0.2f), Color.Transparent)), size.minDimension / 2f)
            if (progress == null) {
                drawArc(TabInk.Saved.copy(alpha = 0.5f), 0f, 360f, false, topLeft, arc, style = Stroke(2.dp.toPx()))
            } else {
                drawArc(Color.Black.copy(alpha = 0.35f), 0f, 360f, false, topLeft, arc, style = Stroke(stroke))
                val sweep = 360f * progress
                if (sweep > 0f) {
                    drawArc(TabInk.Saved.copy(alpha = 0.28f), -90f, sweep, false, topLeft, arc, style = Stroke(stroke * 2f, cap = StrokeCap.Round))
                    drawArc(TabInk.Saved, -90f, sweep, false, topLeft, arc, style = Stroke(stroke, cap = StrokeCap.Round))
                }
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            val figure = approx(ledger.savedWeek)
            HeroFigure(figure, TabInk.Saved, if (figure.length > 6) 28.sp else 38.sp)
            Text("BACK", style = MaterialTheme.typography.labelMedium, color = Velvet.TextDim, letterSpacing = 3.sp)
            if (ledger.goalReached) {
                Spacer(Modifier.height(2.dp))
                Text("GOAL MET", style = MaterialTheme.typography.labelSmall, color = TabInk.Saved, letterSpacing = 2.sp)
            }
        }
    }
}

/** Icon, name, a two-tone bar (used, then back) and the time back. */
@Composable
private fun AppRow(app: AppLedger, label: String, icon: ImageBitmap?, top: Long) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        AppIcon(icon, label, 28.dp)
        Spacer(Modifier.width(10.dp))
        Text(label, style = MaterialTheme.typography.titleSmall, color = Velvet.Text, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
        Spacer(Modifier.width(8.dp))
        Canvas(Modifier.width(64.dp).height(6.dp)) {
            val r = CornerRadius(size.height / 2f)
            drawRoundRect(Color.White.copy(alpha = 0.07f), cornerRadius = r)
            val used = size.width * app.usedWeek / top
            val saved = size.width * app.savedWeek / top
            if (saved > 0f) drawRoundRect(TabInk.Saved, Offset(0f, 0f), Size((used + saved).coerceAtLeast(size.height), size.height), r)
            if (used > 0f) drawRoundRect(TabInk.Used, Offset(0f, 0f), Size(used.coerceAtLeast(size.height), size.height), r)
        }
        Text(
            if (app.savedWeek > 0) "+" + TimeText.short(app.savedWeek) else "0m",
            fontFamily = Mono,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            color = if (app.savedWeek > 0) TabInk.Saved else Velvet.TextFaint,
            textAlign = TextAlign.End,
            modifier = Modifier.width(64.dp),
        )
    }
}

@Composable
private fun TotalLine(label: String, value: String, accent: Color, bold: Boolean = false) {
    Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(8.dp).clip(RoundedCornerShape(2.dp)).background(accent))
        Spacer(Modifier.width(8.dp))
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
        Text(value, fontFamily = Mono, fontSize = if (bold) 15.sp else 13.sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal, color = Velvet.Text)
    }
}

/**
 * Monday to Sunday, a pair of bars a day: time used (pink) beside time back (mint). Tap a day and the
 * legend line turns into that day's numbers; tap it again to clear.
 */
@Composable
fun WeekChart(week: List<DayTally>, today: LocalDate, initial: Int? = null) {
    var selected by remember(week) { mutableStateOf(initial) }
    val measurer = rememberTextMeasurer()
    val day = selected?.let { week.getOrNull(it) }
    Column(Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().height(22.dp), verticalAlignment = Alignment.CenterVertically) {
            if (day == null) {
                LegendKey(TabInk.Used, "Used")
                Spacer(Modifier.width(14.dp))
                LegendKey(TabInk.Saved, "Back")
            } else {
                Text(
                    day.date.dayOfWeek.getDisplayName(DateStyle.SHORT, Locale.US),
                    fontFamily = Mono,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Velvet.Text,
                )
                Spacer(Modifier.width(12.dp))
                if (day.date.isAfter(today)) {
                    Text("still to come", fontFamily = Mono, fontSize = 12.sp, color = Velvet.TextDim)
                } else {
                    LegendKey(TabInk.Used, TimeText.short(day.usedMillis), mono = true)
                    Spacer(Modifier.width(14.dp))
                    LegendKey(TabInk.Saved, approx(day.savedMillis), mono = true)
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        val top = week.maxOfOrNull { maxOf(it.usedMillis, it.savedMillis) } ?: 0L
        val hours = ceil(top / 3_600_000.0).toLong().coerceAtLeast(1)
        val scaleTop = hours * 3_600_000L
        val labelStyle = TextStyle(fontFamily = DmSans, fontSize = 10.sp, color = Velvet.TextFaint)
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(120.dp)
                .pointerInput(week) {
                    detectTapGestures { p ->
                        val i = (p.x / (size.width / 7f)).toInt().coerceIn(0, 6)
                        selected = if (selected == i) null else i
                    }
                },
        ) {
            val chartTop = 14.dp.toPx()
            val plotH = size.height - chartTop
            val slot = size.width / 7f
            selected?.let { s ->
                drawRoundRect(
                    Velvet.Surface2.copy(alpha = 0.7f),
                    topLeft = Offset(slot * s + 2.dp.toPx(), 0f),
                    size = Size(slot - 4.dp.toPx(), size.height),
                    cornerRadius = CornerRadius(8.dp.toPx()),
                )
            }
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
private fun LegendKey(color: Color, label: String, mono: Boolean = false) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(6.dp))
        if (mono) {
            Text(label, fontFamily = Mono, fontSize = 12.sp, color = Velvet.Text)
        } else {
            Text(label, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        }
    }
}

/** A small rounded toggle under the receipt. */
@Composable
private fun SmallPill(text: String, icon: ImageVector, on: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(50)
    Row(
        Modifier
            .clip(shape)
            .background(if (on) Velvet.Surface2 else Velvet.Surface.copy(alpha = 0.8f))
            .border(1.dp, if (on) Velvet.Brass.copy(alpha = 0.7f) else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, tint = Velvet.Brass, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(6.dp))
        Text(text, style = MaterialTheme.typography.labelLarge, color = Velvet.Text)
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
