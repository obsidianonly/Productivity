package com.velvetrope.app.ui.settings

import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.PermissionKind
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.components.PermissionChecklist
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PillButton
import com.velvetrope.app.ui.components.SectionCard
import com.velvetrope.app.ui.onboarding.Research
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorState
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Persona
import com.velvetrope.core.Tier
import com.velvetrope.core.Trust
import com.velvetrope.core.TrustEvent
import com.velvetrope.core.ordinal

@Composable
fun SettingsScreen(
    state: DoorState,
    perms: PermissionStatus,
    version: String,
    onBack: () -> Unit,
    onPersona: (Persona) -> Unit,
    onGrant: (PermissionKind) -> Unit,
    onGuests: () -> Unit,
    dutyText: String,
    onHours: () -> Unit,
    onBook: () -> Unit,
    onSounds: (Boolean) -> Unit = {},
    onHaptics: (Boolean) -> Unit = {},
) {
    SpotlightBackdrop(curtains = false) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            TopBar("The back office", onBack)
            SectionCard(title = "Your bouncer") {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Persona.entries.forEach { p ->
                        val selected = p == state.persona
                        Column(
                            Modifier
                                .clip(RoundedCornerShape(16.dp))
                                .background(if (selected) Velvet.VelvetDeep.copy(alpha = 0.5f) else Color.Transparent)
                                .border(if (selected) 1.5.dp else 0.dp, if (selected) Velvet.Brass else Color.Transparent, RoundedCornerShape(16.dp))
                                .clickable { onPersona(p) }
                                .padding(8.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            PersonaPortrait(p, 58.dp)
                            Spacer(Modifier.height(6.dp))
                            Text(p.displayName, style = MaterialTheme.typography.labelMedium, color = if (selected) Velvet.BrassLight else Velvet.TextDim)
                        }
                    }
                }
                Spacer(Modifier.height(10.dp))
                Text("${state.persona.title}. ${state.persona.tagline}", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
            }
            SectionCard(
                title = "Door hours",
                trailing = { PillButton("Edit", onClick = onHours, filled = false) },
            ) {
                Text(dutyText, style = MaterialTheme.typography.titleSmall, color = Velvet.Text)
                Spacer(Modifier.height(4.dp))
                Text(
                    if (state.schedule.alwaysOn) "The bouncer works around the clock. Set shifts to give yourself time off."
                    else "${state.schedule.shifts.size} shift(s). Off duty, guarded apps open freely and nothing counts.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextDim,
                )
            }
            SectionCard(
                title = "Excuse Book · ${state.excuseBook.size}/${ExcuseBook.CAPACITY}",
                trailing = { PillButton("Open", onClick = onBook, filled = false) },
            ) {
                Text(
                    "Your own excuses. Only ${ExcuseBook.CAPACITY} fit; a new one tears out the one you used longest ago. Tear out any you're done with.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextDim,
                )
            }
            SectionCard(title = "Sounds & haptics") {
                Toggle("Sounds", "Small door sounds. Never while your phone is on vibrate or silent.", state.sounds, onSounds)
                Spacer(Modifier.height(10.dp))
                Toggle("Haptics", "A nudge when the rope opens, a tick while you wait, a thud when the door says no.", state.haptics, onHaptics)
            }
            SectionCard(title = "What the bouncer needs") {
                PermissionChecklist(perms, onGrant)
            }
            SectionCard(
                title = "Guest list",
                trailing = { PillButton("Edit", onClick = onGuests, filled = false) },
            ) {
                Text(
                    "${state.guestList.size} apps need a reason to open.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Velvet.TextDim,
                )
            }
            SectionCard(title = "House rules") {
                Rule(TrustEvent.WALKED_AWAY, "Walk away from the door", Velvet.Mint)
                Rule(TrustEvent.PROMISE_KEPT, "Leave before your time runs out", Velvet.Mint)
                Rule(TrustEvent.LEFT_IN_GRACE, "Leave within a minute of “time's up”", Velvet.TextDim)
                Rule(TrustEvent.BUSY_DAY, "Go in a ${ordinal(Trust.FREE_VISITS_PER_DAY + 1)} time (or more) in one day", Velvet.Amber)
                Rule(TrustEvent.PUSHED, "Push for more minutes than offered", Velvet.Amber)
                Rule(TrustEvent.EXTENDED, "Beg for two more minutes", Velvet.Amber)
                Rule(TrustEvent.PROMISE_BROKEN, "Break your promise", Velvet.Danger)
                Rule(TrustEvent.LOCKDOWN_BROKEN, "End a lockdown early", Velvet.Danger)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Good moves earn ${Trust.DAILY_GAIN_CAP} points a day at most. Losses have no limit. " +
                        "VIP starts at ${Tier.VIP.minScore}, Legend at ${Tier.LEGEND.minScore}.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextDim,
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    "Every visit today makes the line longer: 0, 5, 15, 30, 45, then 60 seconds. " +
                        "VIPs skip a step, Legends skip two; Thin Ice and Blacklisted add one.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextFaint,
                )
            }
            SectionCard(title = "The research") {
                Research.sources.forEachIndexed { i, src ->
                    if (i > 0) Spacer(Modifier.height(10.dp))
                    Text(src.finding, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text)
                    Text(src.cite, style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint)
                }
                Spacer(Modifier.height(10.dp))
                Text(
                    "Time back is an estimate: a walk-away counts as one usual visit to that app, measured from your phone's usage before the Bouncer.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextDim,
                )
            }
            SectionCard(title = "Privacy") {
                Text(
                    "No AI. No account. No internet permission at all. Your excuses never leave this phone, and no Accessibility service is used.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Velvet.TextDim,
                )
            }
            Text(
                "Bouncer $version",
                style = MaterialTheme.typography.labelSmall,
                color = Velvet.TextFaint,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp),
            )
        }
    }
}

@Composable
private fun Toggle(title: String, body: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).clickable { onChange(!checked) }.padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall, color = Velvet.Text)
            Text(body, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        }
        Spacer(Modifier.width(12.dp))
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Velvet.Night,
                checkedTrackColor = Velvet.Brass,
                checkedBorderColor = Velvet.Brass,
                uncheckedThumbColor = Velvet.TextDim,
                uncheckedTrackColor = Velvet.Surface2,
                uncheckedBorderColor = Velvet.Outline,
            ),
        )
    }
}

@Composable
private fun Rule(event: TrustEvent, text: String, color: Color) {
    Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(Trust.signed(event.delta), fontFamily = Anton, fontSize = 17.sp, color = color, modifier = Modifier.width(44.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text)
    }
}
