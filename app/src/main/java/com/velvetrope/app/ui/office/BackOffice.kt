package com.velvetrope.app.ui.office

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.Icon
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.ImageBitmap
import com.velvetrope.app.data.Duty
import com.velvetrope.app.ui.home.ShortcutRow
import com.velvetrope.app.ui.research.Study
import com.velvetrope.app.ui.research.StudyArt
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
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorState
import com.velvetrope.core.Persona
import com.velvetrope.core.Tier
import com.velvetrope.core.Trust
import com.velvetrope.core.TrustEvent
import com.velvetrope.core.ordinal

@Composable
fun BackOfficeScreen(
    state: DoorState,
    perms: PermissionStatus,
    version: String,
    duty: Duty,
    dutyDetail: String,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    onPersona: (Persona) -> Unit,
    onGrant: (PermissionKind) -> Unit,
    onGuests: () -> Unit,
    onHours: () -> Unit,
    onBook: () -> Unit,
    onResearch: () -> Unit,
    onSounds: (Boolean) -> Unit = {},
    onHaptics: (Boolean) -> Unit = {},
    rulesOpen: Boolean = false,
) {
    var rules by rememberSaveable { mutableStateOf(rulesOpen) }
    SpotlightBackdrop(curtains = false) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("BACK OFFICE", fontFamily = Anton, fontSize = 30.sp, letterSpacing = 1.sp, color = Velvet.Text, modifier = Modifier.padding(top = 6.dp))

            Group("The door")
            ShortcutRow(state, duty, dutyDetail, appLabel, appIcon, onHours, onGuests, onBook)

            Group("Your bouncer")
            SectionCard {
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
                Spacer(Modifier.height(14.dp))
                Box(Modifier.fillMaxWidth().height(1.dp).background(Velvet.Outline.copy(alpha = 0.7f)))
                Spacer(Modifier.height(12.dp))
                Toggle("Sounds", "Small door sounds. Never on vibrate or silent.", state.sounds, onSounds)
                Spacer(Modifier.height(8.dp))
                Toggle("Haptics", "A nudge at the rope, a tick while you wait.", state.haptics, onHaptics)
            }

            Group("What the bouncer needs")
            SectionCard {
                PermissionChecklist(perms, onGrant)
            }

            Group("About")
            ResearchRow(onResearch)
            SectionCard(
                title = "House rules",
                trailing = { PillButton(if (rules) "Hide" else "Show", onClick = { rules = !rules }, filled = false) },
            ) {
                Text(
                    "Good moves earn trust, slips cost it. Your card's tier follows the score.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextDim,
                )
                AnimatedVisibility(rules) {
                    Column(Modifier.padding(top = 10.dp)) {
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
                }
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
                modifier = Modifier.fillMaxWidth().padding(top = 4.dp, bottom = 12.dp),
            )
        }
    }
}

/** A brass heading with a hairline, above each group. */
@Composable
private fun Group(title: String) {
    Row(Modifier.padding(top = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(title.uppercase(), style = MaterialTheme.typography.labelMedium, color = Velvet.Brass, letterSpacing = 2.sp)
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f).height(1.dp).background(Velvet.Brass.copy(alpha = 0.28f)))
    }
}

/** The door into the research library: three of its pictures fanned out. */
@Composable
private fun ResearchRow(onClick: () -> Unit) {
    val shape = RoundedCornerShape(24.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(Velvet.Surface2.copy(alpha = 0.95f), Velvet.Surface.copy(alpha = 0.95f))))
            .border(1.dp, Velvet.Brass.copy(alpha = 0.4f), shape)
            .clickable(onClick = onClick)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.width(44.dp + 26.dp * 2).height(52.dp)) {
            listOf(Study.WORLD, Study.CHECKING, Study.PAUSE).forEachIndexed { i, study ->
                StudyArt(study, Modifier.offset(x = 26.dp * i).size(52.dp), corner = 12.dp)
            }
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text("THE RESEARCH", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
            Spacer(Modifier.height(2.dp))
            Text("${Study.entries.size} studies, in plain words", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        }
        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(22.dp))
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
