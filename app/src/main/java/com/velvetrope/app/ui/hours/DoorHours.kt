package com.velvetrope.app.ui.hours

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TimePicker
import androidx.compose.material3.TimePickerDefaults
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.velvetrope.app.data.Duty
import com.velvetrope.app.ui.components.GhostButton
import com.velvetrope.app.ui.components.PillButton
import com.velvetrope.app.ui.components.RadioDot
import com.velvetrope.app.ui.components.SectionCard
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Persona
import com.velvetrope.core.Schedule
import com.velvetrope.core.Shift
import com.velvetrope.core.ShiftPresets
import java.time.LocalDateTime
import java.time.LocalTime

private val DAY_LETTERS = listOf("M", "T", "W", "T", "F", "S", "S")
private val DAY_NAMES = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")

/** The bouncer's shifts: always on, or only at the times the user picks. */
@Composable
fun DoorHoursScreen(
    schedule: Schedule,
    persona: Persona,
    now: LocalDateTime,
    is24h: Boolean,
    clock: (LocalTime) -> String,
    onChange: (Schedule) -> Unit,
    onBack: () -> Unit,
) {
    // Which time is being edited: shift index and start/end.
    var editing by remember { mutableStateOf<Pair<Int, Boolean>?>(null) }
    val duty = Duty.of(schedule, now)

    SpotlightBackdrop(curtains = false) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            TopBar("Door hours", onBack)
            Text(
                "When should ${persona.displayName} work the door? Off the clock, the rope is down: guarded apps open freely and nothing counts against you.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.TextDim,
            )
            DutyBanner(duty, now, clock)
            ModeCard(
                title = "Always on duty",
                body = "Every app on the guest list needs a reason, day and night.",
                selected = schedule.alwaysOn,
                onClick = { onChange(schedule.copy(alwaysOn = true)) },
            )
            ModeCard(
                title = "On a schedule",
                body = "Pick the days and hours that matter. Up to ${Schedule.MAX_SHIFTS} shifts.",
                selected = !schedule.alwaysOn,
                onClick = {
                    val shifts = schedule.shifts.ifEmpty { listOf(ShiftPresets.EVENINGS) }
                    onChange(Schedule(alwaysOn = false, shifts = shifts))
                },
            )
            if (!schedule.alwaysOn) {
                SectionCard(title = "The week") {
                    WeekChart(schedule, now, Modifier.fillMaxWidth())
                }
                Text(
                    "SHIFTS · ${schedule.shifts.size}/${Schedule.MAX_SHIFTS}",
                    style = MaterialTheme.typography.labelMedium,
                    color = Velvet.Brass,
                )
                if (schedule.shifts.isEmpty()) {
                    Text(
                        "No shifts yet, so the bouncer never works. Add one below.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Velvet.Amber,
                    )
                }
                schedule.shifts.forEachIndexed { i, shift ->
                    ShiftCard(
                        number = i + 1,
                        shift = shift,
                        clock = clock,
                        onShift = { changed -> onChange(schedule.copy(shifts = schedule.shifts.toMutableList().also { it[i] = changed })) },
                        onDelete = { onChange(schedule.copy(shifts = schedule.shifts.filterIndexed { j, _ -> j != i })) },
                        onEditTime = { start -> editing = i to start },
                    )
                }
                if (schedule.shifts.size < Schedule.MAX_SHIFTS) {
                    AddShift { onChange(schedule.copy(shifts = schedule.shifts + Shift((1..5).toSet(), 21 * 60, 23 * 60))) }
                    Text("QUICK SHIFTS", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
                    Presets(schedule) { preset -> onChange(schedule.copy(shifts = schedule.shifts + preset)) }
                }
            }
            Spacer(Modifier.height(12.dp))
        }
    }

    val edit = editing
    val shift = edit?.let { schedule.shifts.getOrNull(it.first) }
    if (edit != null && shift != null) {
        val (index, start) = edit
        TimeDialog(
            title = if (start) "Shift starts" else "Shift ends",
            minuteOfDay = if (start) shift.start else shift.end,
            is24h = is24h,
            onDismiss = { editing = null },
            onPick = { picked ->
                val changed = if (start) shift.copy(start = picked) else shift.copy(end = picked)
                onChange(schedule.copy(shifts = schedule.shifts.toMutableList().also { it[index] = changed }))
                editing = null
            },
        )
    }
}

@Composable
private fun DutyBanner(duty: Duty, now: LocalDateTime, clock: (LocalTime) -> String) {
    val on = duty.onDuty
    val color = if (on) Velvet.NeonPink else Velvet.Mint
    val shape = RoundedCornerShape(20.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(color.copy(alpha = 0.18f), Velvet.Surface)))
            .border(1.dp, color.copy(alpha = 0.55f), shape)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(12.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(if (on) "ROPE IS UP" else "ROPE IS DOWN", fontFamily = Anton, fontSize = 18.sp, letterSpacing = 1.sp, color = color)
            Text(duty.headline(now, clock), style = MaterialTheme.typography.bodyMedium, color = Velvet.Text)
        }
    }
}

@Composable
private fun ModeCard(title: String, body: String, selected: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(22.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(
                if (selected) Brush.linearGradient(listOf(Velvet.VelvetDeep.copy(alpha = 0.9f), Velvet.Surface2))
                else Brush.linearGradient(listOf(Velvet.Surface2, Velvet.Surface)),
            )
            .border(if (selected) 2.dp else 1.dp, if (selected) Velvet.Brass else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(18.dp),
    ) {
        RadioDot(selected, Modifier.padding(top = 3.dp))
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = Velvet.Text, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            Text(body, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        }
    }
}

/** On-duty minute ranges for ISO [day], from every shift. */
private fun dutyRanges(schedule: Schedule, day: Int): List<IntRange> {
    if (schedule.alwaysOn) return listOf(0..1440)
    val previous = if (day == 1) 7 else day - 1
    return schedule.shifts.flatMap { s ->
        when {
            s.allDay -> if (day in s.days) listOf(0..1440) else emptyList()
            s.overnight -> listOfNotNull(
                if (day in s.days) s.start..1440 else null,
                if (previous in s.days && s.end > 0) 0..s.end else null,
            )
            else -> if (day in s.days) listOf(s.start..s.end) else emptyList()
        }
    }
}

/** Seven rows, one per day, with the bouncer's hours drawn as glowing neon bars. */
@Composable
fun WeekChart(schedule: Schedule, now: LocalDateTime, modifier: Modifier = Modifier) {
    val today = now.dayOfWeek.value
    val nowMinute = now.hour * 60 + now.minute
    Column(modifier) {
        (1..7).forEach { day ->
            Row(Modifier.fillMaxWidth().height(26.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    DAY_NAMES[day - 1].uppercase(),
                    style = MaterialTheme.typography.labelSmall,
                    color = if (day == today) Velvet.BrassLight else Velvet.TextFaint,
                    fontWeight = if (day == today) FontWeight.Bold else FontWeight.Normal,
                    modifier = Modifier.width(40.dp),
                )
                val ranges = dutyRanges(schedule, day)
                Canvas(Modifier.weight(1f).height(14.dp)) {
                    val h = size.height
                    val r = CornerRadius(h / 2f)
                    drawRoundRect(Color.White.copy(alpha = 0.05f), cornerRadius = r)
                    // Hour guides every 6 hours.
                    for (g in 1..3) {
                        val x = size.width * g / 4f
                        drawLine(Color.White.copy(alpha = 0.08f), Offset(x, 0f), Offset(x, h), strokeWidth = 1.dp.toPx())
                    }
                    ranges.forEach { range ->
                        val x0 = size.width * range.first / 1440f
                        val x1 = size.width * range.last / 1440f
                        val w = (x1 - x0).coerceAtLeast(2f)
                        drawRoundRect(Velvet.NeonPink.copy(alpha = 0.28f), Offset(x0, -h * 0.25f), Size(w, h * 1.5f), r)
                        drawRoundRect(
                            Brush.horizontalGradient(listOf(Velvet.VelvetRed, Velvet.NeonPink), startX = x0, endX = x0 + w),
                            Offset(x0, 0f), Size(w, h), r,
                        )
                    }
                    if (day == today) {
                        val x = size.width * nowMinute / 1440f
                        drawLine(Velvet.BrassLight, Offset(x, -h * 0.35f), Offset(x, h * 1.35f), strokeWidth = 2.dp.toPx())
                        drawCircle(Velvet.BrassLight, radius = 3.5.dp.toPx(), center = Offset(x, -h * 0.35f))
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(start = 40.dp, top = 4.dp)) {
            listOf("00", "06", "12", "18", "24").forEachIndexed { i, label ->
                Text(
                    label,
                    style = MaterialTheme.typography.labelSmall,
                    color = Velvet.TextFaint,
                    textAlign = when (i) {
                        0 -> TextAlign.Start
                        4 -> TextAlign.End
                        else -> TextAlign.Center
                    },
                    modifier = Modifier.weight(if (i == 0 || i == 4) 0.5f else 1f),
                )
            }
        }
    }
}

@Composable
private fun ShiftCard(
    number: Int,
    shift: Shift,
    clock: (LocalTime) -> String,
    onShift: (Shift) -> Unit,
    onDelete: () -> Unit,
    onEditTime: (start: Boolean) -> Unit,
) {
    SectionCard(
        title = "Shift $number",
        trailing = {
            Box(
                Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onDelete),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Default.Delete, contentDescription = "Delete shift", tint = Velvet.TextFaint, modifier = Modifier.size(20.dp))
            }
        },
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            (1..7).forEach { day ->
                val on = day in shift.days
                Box(
                    Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(if (on) Brush.linearGradient(listOf(Velvet.VelvetRed, Velvet.NeonPink)) else Brush.linearGradient(listOf(Velvet.Surface, Velvet.Surface)))
                        .border(1.dp, if (on) Velvet.NeonPink else Velvet.Outline, CircleShape)
                        .clickable { onShift(shift.copy(days = if (on) shift.days - day else shift.days + day)) },
                    contentAlignment = Alignment.Center,
                ) {
                    Text(DAY_LETTERS[day - 1], fontWeight = FontWeight.Bold, fontSize = 14.sp, color = if (on) Velvet.Text else Velvet.TextFaint)
                }
            }
        }
        if (shift.days.isEmpty()) {
            Spacer(Modifier.height(8.dp))
            Text("Pick at least one day.", style = MaterialTheme.typography.bodySmall, color = Velvet.Amber)
        }
        Spacer(Modifier.height(16.dp))
        if (shift.allDay) {
            Text("ALL DAY", fontFamily = Anton, fontSize = 30.sp, color = Velvet.BrassLight, letterSpacing = 1.sp)
            Text("From midnight to midnight on the days above.", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                TimeBox("Starts", clock(time(shift.start)), null, Modifier.weight(1f)) { onEditTime(true) }
                Icon(
                    Icons.AutoMirrored.Filled.ArrowForward,
                    contentDescription = null,
                    tint = Velvet.Brass,
                    modifier = Modifier.padding(horizontal = 10.dp).size(22.dp),
                )
                TimeBox(
                    "Ends",
                    if (shift.end == 0) "Midnight" else clock(time(shift.end)),
                    if (shift.overnight && shift.end > 0) "+1" else null,
                    Modifier.weight(1f),
                ) { onEditTime(false) }
            }
            if (shift.overnight && shift.end > 0) {
                Spacer(Modifier.height(8.dp))
                Text("Overnight: ends the next morning.", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
            }
        }
        Spacer(Modifier.height(12.dp))
        PillButton(
            if (shift.allDay) "Set hours" else "Make it all day",
            onClick = { onShift(if (shift.allDay) shift.copy(start = 9 * 60, end = 17 * 60) else shift.copy(start = 0, end = 0)) },
            filled = false,
            color = Velvet.TextDim,
        )
    }
}

private fun time(minuteOfDay: Int): LocalTime = LocalTime.of(minuteOfDay / 60 % 24, minuteOfDay % 60)

@Composable
private fun TimeBox(label: String, value: String, suffix: String?, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier
            .clip(shape)
            .background(Velvet.Night.copy(alpha = 0.6f))
            .border(1.dp, Velvet.Brass.copy(alpha = 0.5f), shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 10.dp),
    ) {
        Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint)
        Row(verticalAlignment = Alignment.Top) {
            Text(value, fontFamily = Anton, fontSize = 28.sp, color = Velvet.Text, maxLines = 1)
            if (suffix != null) {
                Spacer(Modifier.width(4.dp))
                Text(suffix, fontFamily = Anton, fontSize = 14.sp, color = Velvet.NeonPink)
            }
        }
    }
}

@Composable
private fun AddShift(onClick: () -> Unit) {
    val shape = RoundedCornerShape(20.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .border(1.5.dp, Velvet.Brass.copy(alpha = 0.6f), shape)
            .clickable(onClick = onClick)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Icon(Icons.Default.Add, contentDescription = null, tint = Velvet.Brass, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(8.dp))
        Text("Add a shift", style = MaterialTheme.typography.labelLarge, color = Velvet.Brass)
    }
}

@Composable
private fun Presets(schedule: Schedule, onAdd: (Shift) -> Unit) {
    val details = mapOf(
        ShiftPresets.WORK_HOURS to "Mon–Fri · 9–17",
        ShiftPresets.EVENINGS to "Every day · 20–24",
        ShiftPresets.LATE_NIGHT to "Every day · 23–07",
        ShiftPresets.WEEKENDS to "Sat–Sun · all day",
    )
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        ShiftPresets.all.chunked(2).forEach { pair ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                pair.forEach { (name, shift) ->
                    val added = shift in schedule.shifts
                    val shape = RoundedCornerShape(18.dp)
                    Column(
                        Modifier
                            .weight(1f)
                            .clip(shape)
                            .background(Velvet.Surface)
                            .border(1.dp, if (added) Velvet.NeonPink.copy(alpha = 0.6f) else Velvet.Outline, shape)
                            .clickable(enabled = !added) { onAdd(shift) }
                            .padding(14.dp),
                    ) {
                        Text(name, style = MaterialTheme.typography.titleSmall, color = if (added) Velvet.NeonPink else Velvet.Text, fontWeight = FontWeight.Bold)
                        Text(if (added) "Added" else details.getValue(shift), style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TimeDialog(title: String, minuteOfDay: Int, is24h: Boolean, onDismiss: () -> Unit, onPick: (Int) -> Unit) {
    val state = rememberTimePickerState(minuteOfDay / 60 % 24, minuteOfDay % 60, is24h)
    Dialog(onDismissRequest = onDismiss) {
        val shape = RoundedCornerShape(28.dp)
        Column(
            Modifier
                .clip(shape)
                .background(Velvet.Surface)
                .border(1.dp, Velvet.Outline, shape)
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(title.uppercase(), fontFamily = Anton, fontSize = 22.sp, letterSpacing = 1.sp, color = Velvet.BrassLight)
            Spacer(Modifier.height(16.dp))
            TimePicker(
                state = state,
                colors = TimePickerDefaults.colors(
                    clockDialColor = Velvet.Surface2,
                    clockDialSelectedContentColor = Velvet.Text,
                    clockDialUnselectedContentColor = Velvet.TextDim,
                    selectorColor = Velvet.NeonPink,
                    containerColor = Velvet.Surface,
                    periodSelectorBorderColor = Velvet.Outline,
                    periodSelectorSelectedContainerColor = Velvet.VelvetDeep,
                    periodSelectorUnselectedContainerColor = Velvet.Surface,
                    periodSelectorSelectedContentColor = Velvet.Text,
                    periodSelectorUnselectedContentColor = Velvet.TextDim,
                    timeSelectorSelectedContainerColor = Velvet.VelvetDeep,
                    timeSelectorUnselectedContainerColor = Velvet.Surface2,
                    timeSelectorSelectedContentColor = Velvet.Text,
                    timeSelectorUnselectedContentColor = Velvet.TextDim,
                ),
            )
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End, verticalAlignment = Alignment.CenterVertically) {
                GhostButton("Cancel", onClick = onDismiss)
                Spacer(Modifier.width(8.dp))
                PillButton("Set", onClick = { onPick(state.hour * 60 + state.minute) })
            }
        }
    }
}
