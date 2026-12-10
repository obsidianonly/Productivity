package com.velvetrope.app.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.data.Duty
import com.velvetrope.app.ui.PermissionKind
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PillButton
import com.velvetrope.app.ui.components.SectionCard
import com.velvetrope.app.ui.components.SpeechBubble
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.StatTile
import com.velvetrope.app.ui.components.StatusCard
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorEngine
import com.velvetrope.core.DoorEvent
import com.velvetrope.core.DoorState
import com.velvetrope.core.EventType
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.SavedExcuse
import com.velvetrope.core.TierChange
import com.velvetrope.core.Trust
import com.velvetrope.core.WeeklyWrap
import com.velvetrope.core.TimeLedger
import com.velvetrope.core.Persona
import com.velvetrope.app.ui.components.EmptyState
import com.velvetrope.app.ui.components.Quiet
import com.velvetrope.app.ui.components.quietLine
import com.velvetrope.app.ui.tab.GoalParty
import com.velvetrope.app.ui.tab.TimeBackCard

@Immutable
data class TodayStats(val visits: Int, val walkAways: Int, val kept: Int, val log: List<DoorEvent>) {
    companion object {
        fun of(engine: DoorEngine, state: DoorState, now: Long): TodayStats {
            val today = engine.eventsToday(state, now)
            return TodayStats(
                visits = today.count { it.type == EventType.ENTERED },
                walkAways = today.count { it.type == EventType.WALKED_AWAY },
                kept = today.count { it.type == EventType.PROMISE_KEPT || it.type == EventType.LEFT_IN_GRACE },
                log = today.asReversed().take(8),
            )
        }
    }
}

@Composable
fun HomeScreen(
    state: DoorState,
    perms: PermissionStatus,
    greeting: String,
    today: TodayStats,
    wrap: WeeklyWrap,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    formatTime: (Long) -> String,
    duty: Duty,
    dutyDetail: String,
    onWrapped: () -> Unit,
    onGuests: () -> Unit,
    onSettings: () -> Unit,
    onFix: (PermissionKind) -> Unit,
    onHours: () -> Unit,
    onBook: () -> Unit,
    animate: Boolean = true,
    ceremony: TierChange? = null,
    ceremonyLine: String = "",
    onCeremonyDone: () -> Unit = {},
    ledger: TimeLedger? = null,
    onTab: () -> Unit = {},
    goalParty: Boolean = false,
    goalLine: String = "",
    onGoalPartyDone: () -> Unit = {},
) {
    Box(Modifier.fillMaxSize()) {
        HomeList(state, perms, greeting, today, wrap, appLabel, appIcon, formatTime, duty, dutyDetail, onWrapped, onGuests, onSettings, onFix, onHours, onBook, animate, ledger, onTab)
        val partyGoal = ledger?.goalMinutes
        when {
            ceremony != null -> TierCeremony(ceremony, state.persona, ceremonyLine, animate, onCeremonyDone)
            goalParty && ledger != null && partyGoal != null ->
                GoalParty(state.persona, ledger.savedWeek, partyGoal, goalLine, animate, onGoalPartyDone)
        }
    }
}

@Composable
private fun HomeList(
    state: DoorState,
    perms: PermissionStatus,
    greeting: String,
    today: TodayStats,
    wrap: WeeklyWrap,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    formatTime: (Long) -> String,
    duty: Duty,
    dutyDetail: String,
    onWrapped: () -> Unit,
    onGuests: () -> Unit,
    onSettings: () -> Unit,
    onFix: (PermissionKind) -> Unit,
    onHours: () -> Unit,
    onBook: () -> Unit,
    animate: Boolean,
    ledger: TimeLedger?,
    onTab: () -> Unit,
) {
    SpotlightBackdrop(curtains = false) {
        LazyColumn(
            Modifier.fillMaxSize().systemBarsPadding(),
            contentPadding = PaddingValues(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    NeonSign("BOUNCER", fontSize = 30.sp, flicker = animate, textAlign = TextAlign.Start, modifier = Modifier.weight(1f))
                    Box(
                        Modifier
                            .size(46.dp)
                            .clip(CircleShape)
                            .background(Velvet.Surface2)
                            .border(1.dp, Velvet.Outline, CircleShape)
                            .clickable(onClick = onSettings),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Default.Settings, contentDescription = "Settings", tint = Velvet.TextDim, modifier = Modifier.size(22.dp))
                    }
                }
            }
            item {
                Row(verticalAlignment = Alignment.Top) {
                    PersonaPortrait(state.persona, 68.dp, breathe = animate)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(
                            state.persona.displayName.uppercase() + " IS ON THE DOOR",
                            style = MaterialTheme.typography.labelSmall,
                            color = Velvet.Brass,
                        )
                        Spacer(Modifier.height(6.dp))
                        SpeechBubble(greeting, Modifier.fillMaxWidth(), typewriter = animate)
                    }
                }
            }
            if (!perms.doorReady) {
                item { UnstaffedCard(perms, onFix) }
            }
            item { DutyCard(duty, dutyDetail, state.persona.displayName, onHours) }
            item { StatusCard(state.trust, memberName = state.persona.displayName.uppercase() + "'S GUEST", animate = animate) }
            item { TimeBackCard(ledger, onTab) }
            item { Tonight(today) }
            item { GuestListCard(state, appLabel, appIcon, onGuests) }
            item { WrappedTeaser(wrap, onWrapped) }
            item { BookCard(state.excuseBook, onBook) }
            item { LogCard(today.log, state.persona, appLabel, formatTime) }
            item {
                Text(
                    "No AI · No account · No internet",
                    style = MaterialTheme.typography.labelSmall,
                    color = Velvet.TextFaint,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                )
            }
        }
    }
}

@Composable
private fun UnstaffedCard(perms: PermissionStatus, onFix: (PermissionKind) -> Unit) {
    val shape = RoundedCornerShape(22.dp)
    val missingUsage = !perms.usage
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(Velvet.Danger.copy(alpha = 0.22f), Velvet.Surface)))
            .border(1.dp, Velvet.Danger.copy(alpha = 0.6f), shape)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text("THE DOOR IS UNSTAFFED", fontFamily = Anton, fontSize = 18.sp, color = Velvet.Text, letterSpacing = 1.sp)
            Text(
                if (missingUsage) "Usage access is off, so the bouncer can't see who's coming in."
                else "“Display over other apps” is off, so the bouncer can't step in front.",
                style = MaterialTheme.typography.bodySmall,
                color = Velvet.TextDim,
            )
        }
        Spacer(Modifier.width(10.dp))
        PillButton("Fix", onClick = { onFix(if (missingUsage) PermissionKind.USAGE else PermissionKind.OVERLAY) }, color = Velvet.Danger)
    }
}

/** Is the bouncer working right now? Tap for door hours. */
@Composable
private fun DutyCard(duty: Duty, text: String, name: String, onHours: () -> Unit) {
    val color = if (duty.onDuty) Velvet.NeonPink else Velvet.Mint
    val shape = RoundedCornerShape(20.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(color.copy(alpha = 0.16f), Velvet.Surface)))
            .border(1.dp, color.copy(alpha = 0.5f), shape)
            .clickable(onClick = onHours)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(10.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                if (duty.onDuty) "$name is on duty".uppercase() else "$name is off duty".uppercase(),
                style = MaterialTheme.typography.labelSmall,
                color = color,
                letterSpacing = 1.5.sp,
            )
            Text(text, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text, fontWeight = FontWeight.Medium)
        }
        Text("Door hours", style = MaterialTheme.typography.labelLarge, color = Velvet.TextDim)
        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(22.dp))
    }
}

/** The Excuse Book at a glance: how full it is, and what's in it. */
@Composable
private fun BookCard(book: List<SavedExcuse>, onBook: () -> Unit) {
    SectionCard(
        title = "Excuse Book · ${book.size}/${ExcuseBook.CAPACITY}",
        trailing = { PillButton("Open", onClick = onBook, filled = false) },
    ) {
        if (book.isEmpty()) {
            Text(
                "Your own excuses land here. Only ${ExcuseBook.CAPACITY} fit; the oldest gets torn out.",
                style = MaterialTheme.typography.bodySmall,
                color = Velvet.TextDim,
            )
        } else {
            ExcuseBook.ordered(book).forEach { saved ->
                Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("“${saved.label}”", style = MaterialTheme.typography.bodyMedium, color = Velvet.Text, modifier = Modifier.weight(1f), maxLines = 1)
                    Text("${saved.uses}×", fontFamily = Anton, fontSize = 15.sp, color = Velvet.Brass)
                }
            }
        }
    }
}

@Composable
private fun Tonight(today: TodayStats) {
    Column {
        Text("TODAY AT THE DOOR", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
        Spacer(Modifier.height(10.dp))
        // Same height for every tile, even when one label wraps onto two lines.
        Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatTile("${today.walkAways}", "Walked away", Velvet.Mint, Modifier.weight(1f).fillMaxHeight())
            StatTile("${today.visits}", "Let in", Velvet.NeonPink, Modifier.weight(1f).fillMaxHeight())
            StatTile("${today.kept}", "Kept word", Velvet.BrassLight, Modifier.weight(1f).fillMaxHeight())
        }
    }
}

@Composable
private fun GuestListCard(state: DoorState, appLabel: (String) -> String, appIcon: (String) -> ImageBitmap?, onGuests: () -> Unit) {
    val apps = state.guestList.sortedBy { appLabel(it).lowercase() }
    SectionCard(
        title = "Guest list · ${apps.size} apps",
        trailing = { PillButton("Edit", onClick = onGuests, filled = false) },
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            apps.take(6).forEach { AppIcon(appIcon(it), appLabel(it), 40.dp) }
            if (apps.size > 6) {
                Text("+${apps.size - 6}", fontFamily = Anton, fontSize = 18.sp, color = Velvet.TextDim)
            }
        }
        Spacer(Modifier.height(12.dp))
        Text(
            "The bouncer steps in the moment one of these opens.",
            style = MaterialTheme.typography.bodySmall,
            color = Velvet.TextDim,
        )
    }
}

@Composable
private fun WrappedTeaser(wrap: WeeklyWrap, onWrapped: () -> Unit) {
    val shape = RoundedCornerShape(24.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(Velvet.VelvetDeep, Velvet.VelvetRed, Velvet.NeonPink.copy(alpha = 0.75f))))
            .border(1.dp, Velvet.NeonPink.copy(alpha = 0.6f), shape)
            .clickable(onClick = onWrapped)
            .padding(20.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text("EXCUSE WRAPPED", fontFamily = Anton, fontSize = 26.sp, color = Velvet.BrassLight, letterSpacing = 1.sp)
            Text(
                wrap.topExcuse?.let { "This week's top excuse: “$it” ×${wrap.topExcuseCount}" } ?: "Your week at the door, ready to share.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.Text,
            )
        }
        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = Velvet.BrassLight, modifier = Modifier.size(30.dp))
    }
}

@Composable
private fun LogCard(log: List<DoorEvent>, persona: Persona, appLabel: (String) -> String, formatTime: (Long) -> String) {
    SectionCard(title = "Tonight's log") {
        if (log.isEmpty()) {
            EmptyState(persona, "Quiet door", quietLine(persona, Quiet.LOG), compact = true)
        } else {
            log.forEachIndexed { i, e ->
                if (i > 0) Spacer(Modifier.height(12.dp))
                LogRow(e, appLabel(e.app), formatTime(e.at))
            }
        }
    }
}

@Composable
private fun LogRow(event: DoorEvent, label: String, time: String) {
    val (text, color) = describe(event, label)
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(10.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(text, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text, fontWeight = FontWeight.Medium)
            val sub = listOfNotNull(time, event.excuseLabel?.let { "“$it”" }).joinToString(" · ")
            Text(sub, style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint)
        }
        if (event.trustDelta != 0) {
            Text(
                Trust.signed(event.trustDelta),
                fontFamily = Anton,
                fontSize = 18.sp,
                color = if (event.trustDelta > 0) Velvet.Mint else Velvet.Danger,
            )
        }
    }
}

private fun describe(e: DoorEvent, app: String): Pair<String, Color> = when (e.type) {
    EventType.ENTERED -> {
        val notes = listOfNotNull("pushed".takeIf { e.pushed }, "one visit too many".takeIf { e.busy })
        "Let into $app for ${e.minutes ?: 0} min" + (if (notes.isEmpty()) "" else notes.joinToString(", ", " (", ")")) to Velvet.NeonPink
    }
    EventType.WALKED_AWAY -> "Walked away from $app" to Velvet.Mint
    EventType.PROMISE_KEPT -> "Left $app on time" to Velvet.Mint
    EventType.LEFT_IN_GRACE -> "Left $app when asked" to Velvet.Mint
    EventType.EXTENDED -> "Begged 2 more minutes on $app" to Velvet.Amber
    EventType.PROMISE_BROKEN -> "Overstayed on $app" to Velvet.Danger
    EventType.BACK_DOOR -> (if (e.again) "Still in $app without a ticket" else "Snuck into $app") to Velvet.Danger
}
