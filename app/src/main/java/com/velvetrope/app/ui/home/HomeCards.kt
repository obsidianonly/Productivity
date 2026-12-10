package com.velvetrope.app.ui.home

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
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
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.GhostButton
import com.velvetrope.app.ui.components.GlowMeter
import com.velvetrope.app.ui.components.PillButton
import com.velvetrope.app.ui.components.SecondaryButton
import com.velvetrope.app.ui.components.SectionCard
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorState
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Lockdown
import com.velvetrope.core.Trust
import com.velvetrope.core.TrustEvent

/** A lockdown in progress: how long is left ("1h 24m"), when it lifts ("6:40 PM"), and 1→0 as it runs. */
@Immutable
data class LockdownUi(val left: String, val ends: String, val progress: Float)

/** Start a lockdown, or watch one run down and (at a price) end it early. */
@Composable
fun LockdownCard(lockdown: LockdownUi?, onStart: (Int) -> Unit, onEnd: () -> Unit, modifier: Modifier = Modifier, picked: Int? = null) {
    if (lockdown != null) ActiveLockdown(lockdown, onEnd, modifier) else LockdownPicker(onStart, modifier, picked)
}

@Composable
private fun LockdownPicker(onStart: (Int) -> Unit, modifier: Modifier, picked: Int?) {
    var hours by rememberSaveable { mutableStateOf(picked) }
    var last by rememberSaveable { mutableIntStateOf(picked ?: Lockdown.HOURS.first()) }
    SectionCard(
        modifier,
        title = "Lockdown",
        trailing = { Icon(Icons.Default.Lock, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(18.dp)) },
    ) {
        Text(
            "Shut every guest-list app for a while, door hours or not. No excuses taken.",
            style = MaterialTheme.typography.bodySmall,
            color = Velvet.TextDim,
        )
        Spacer(Modifier.height(12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Lockdown.HOURS.forEach { h ->
                HourChip("${h}h", selected = hours == h, Modifier.weight(1f)) {
                    hours = if (hours == h) null else h
                    last = h
                }
            }
        }
        AnimatedVisibility(visible = hours != null) {
            Column {
                Spacer(Modifier.height(12.dp))
                SecondaryButton(
                    "Lock the door for ${last}h",
                    onClick = {
                        onStart(last)
                        hours = null
                    },
                    modifier = Modifier.fillMaxWidth(),
                    icon = Icons.Default.Lock,
                    color = Velvet.Danger,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    "Anyone inside gets shown out. Ending it early costs\u00A0${Trust.signed(TrustEvent.LOCKDOWN_BROKEN.delta)}\u00A0trust.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextFaint,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

@Composable
private fun HourChip(text: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val shape = RoundedCornerShape(14.dp)
    Box(
        modifier
            .clip(shape)
            .background(if (selected) Velvet.Danger.copy(alpha = 0.22f) else Velvet.Surface2)
            .border(1.dp, if (selected) Velvet.Danger else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, fontFamily = Anton, fontSize = 20.sp, color = if (selected) Velvet.Text else Velvet.TextDim)
    }
}

@Composable
private fun ActiveLockdown(lockdown: LockdownUi, onEnd: () -> Unit, modifier: Modifier) {
    val shape = RoundedCornerShape(24.dp)
    var confirming by rememberSaveable { mutableStateOf(false) }
    Column(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(Velvet.Danger.copy(alpha = 0.24f), Velvet.Surface)))
            .border(1.dp, Velvet.Danger.copy(alpha = 0.65f), shape)
            .padding(20.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Default.Lock, contentDescription = null, tint = Velvet.Danger, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text("LOCKED DOWN", style = MaterialTheme.typography.labelMedium, color = Velvet.Danger, letterSpacing = 1.5.sp, modifier = Modifier.weight(1f))
            Text("Opens at ${lockdown.ends}", style = MaterialTheme.typography.labelMedium, color = Velvet.TextDim)
        }
        Spacer(Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.Bottom) {
            Text(lockdown.left, fontFamily = Anton, fontSize = 44.sp, color = Velvet.Text)
            Text(" LEFT", fontFamily = Anton, fontSize = 18.sp, color = Velvet.TextDim, modifier = Modifier.padding(bottom = 8.dp))
        }
        Spacer(Modifier.height(6.dp))
        GlowMeter(progress = lockdown.progress, color = Velvet.Danger, modifier = Modifier.fillMaxWidth().height(8.dp))
        Spacer(Modifier.height(10.dp))
        Text(
            "Every app on your guest list stays shut, even outside door hours.",
            style = MaterialTheme.typography.bodySmall,
            color = Velvet.TextDim,
        )
        Spacer(Modifier.height(6.dp))
        if (!confirming) {
            GhostButton(
                "End early  ·  ${Trust.signed(TrustEvent.LOCKDOWN_BROKEN.delta)} trust",
                onClick = { confirming = true },
                color = Velvet.TextFaint,
                modifier = Modifier.fillMaxWidth(),
            )
        } else {
            Spacer(Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "Sure? You lose ${-TrustEvent.LOCKDOWN_BROKEN.delta} trust.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Velvet.Text,
                    modifier = Modifier.weight(1f),
                )
                PillButton("Keep it", onClick = { confirming = false }, filled = false)
                Spacer(Modifier.width(8.dp))
                PillButton("End it", onClick = { confirming = false; onEnd() }, color = Velvet.Danger)
            }
        }
    }
}

/** Door hours, the guest list and the Excuse Book, side by side. */
@Composable
fun ShortcutRow(
    state: DoorState,
    duty: Duty,
    dutyDetail: String,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    onHours: () -> Unit,
    onGuests: () -> Unit,
    onBook: () -> Unit,
) {
    val apps = state.guestList.sortedBy { appLabel(it).lowercase() }
    val limited = apps.count { it in state.dailyLimits }
    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        val dutyColor = if (duty.onDuty) Velvet.NeonPink else Velvet.Mint
        ShortcutTile(
            label = "DOOR HOURS",
            value = if (duty.onDuty) "On duty" else "Off duty",
            sub = dutyDetail,
            accent = dutyColor,
            onClick = onHours,
            modifier = Modifier.weight(1f).fillMaxHeight(),
        ) { Box(Modifier.size(10.dp).clip(CircleShape).background(dutyColor)) }
        ShortcutTile(
            label = "GUEST LIST",
            value = "${apps.size} apps",
            sub = if (limited > 0) "$limited with a daily limit" else "Tap to edit",
            accent = Velvet.Brass,
            onClick = onGuests,
            modifier = Modifier.weight(1f).fillMaxHeight(),
        ) { IconStack(apps.take(3).map { appIcon(it) to appLabel(it) }) }
        ShortcutTile(
            label = "EXCUSE BOOK",
            value = "${state.excuseBook.size}/${ExcuseBook.CAPACITY}",
            sub = ExcuseBook.ordered(state.excuseBook).firstOrNull()?.let { "“${it.label}”" } ?: "Your own excuses",
            accent = Velvet.BrassLight,
            onClick = onBook,
            modifier = Modifier.weight(1f).fillMaxHeight(),
        )
    }
}

@Composable
private fun ShortcutTile(
    label: String,
    value: String,
    sub: String,
    accent: Color,
    onClick: () -> Unit,
    modifier: Modifier,
    badge: (@Composable () -> Unit)? = null,
) {
    val shape = RoundedCornerShape(20.dp)
    Column(
        modifier
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Velvet.Surface2.copy(alpha = 0.92f), Velvet.Surface.copy(alpha = 0.92f))))
            .border(1.dp, Velvet.Outline.copy(alpha = 0.8f), shape)
            .clickable(onClick = onClick)
            .padding(12.dp),
    ) {
        Row(Modifier.fillMaxWidth().height(22.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = accent, letterSpacing = 1.sp, maxLines = 1, modifier = Modifier.weight(1f))
        }
        if (badge != null) {
            Box(Modifier.height(24.dp), contentAlignment = Alignment.CenterStart) { badge() }
        } else {
            Spacer(Modifier.height(24.dp))
        }
        Spacer(Modifier.height(4.dp))
        Text(value, style = MaterialTheme.typography.titleMedium, color = Velvet.Text, fontWeight = FontWeight.SemiBold, maxLines = 1)
        Text(sub, style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint, maxLines = 2, fontSize = 12.sp, lineHeight = 15.sp)
    }
}

@Composable
private fun IconStack(icons: List<Pair<ImageBitmap?, String>>) {
    Box(Modifier.width(22.dp + 14.dp * (icons.size - 1).coerceAtLeast(0))) {
        icons.forEachIndexed { i, (icon, label) ->
            AppIcon(icon, label, 22.dp, Modifier.offset(x = 14.dp * i))
        }
    }
}
