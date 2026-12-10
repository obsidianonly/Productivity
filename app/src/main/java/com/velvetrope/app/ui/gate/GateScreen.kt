package com.velvetrope.app.ui.gate

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.feel.Buzz
import com.velvetrope.app.feel.rememberFeel
import com.velvetrope.app.ui.components.AdmitTicket
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.BrassTag
import com.velvetrope.app.ui.components.GhostButton
import com.velvetrope.app.ui.components.GlowMeter
import com.velvetrope.app.ui.components.HeroExitButton
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.components.SecondaryButton
import com.velvetrope.app.ui.components.SpeechBubble
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TicketChip
import com.velvetrope.app.ui.components.TicketShape
import com.velvetrope.app.ui.components.VelvetRope
import com.velvetrope.app.ui.components.TierPill
import com.velvetrope.app.ui.research.ResearchSlip
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Cue
import com.velvetrope.core.DailyLimit
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Excuses
import com.velvetrope.core.Negotiator
import com.velvetrope.core.Persona
import com.velvetrope.core.Trust
import com.velvetrope.core.TrustEvent
import com.velvetrope.core.ordinal

/** The door itself: the bouncer, the rope, and whatever is being asked right now. */
@Composable
fun GateScreen(ui: GateUi, actions: GateActions, animate: Boolean = true) {
    val glow = when (ui.step) {
        GateStep.TIMES_UP -> Velvet.Amber
        GateStep.WALKED_AWAY -> Velvet.Mint
        GateStep.ADMITTED -> Velvet.Brass
        GateStep.LEFT -> if (ui.keptWord) Velvet.Mint else Velvet.Danger
        GateStep.OVER_LIMIT -> Velvet.Amber
        GateStep.LOCKED -> Velvet.Danger
        else -> Velvet.VelvetRed
    }
    var writing by remember { mutableStateOf(false) }
    val padlock = ui.step == GateStep.LOCKED || ui.step == GateStep.OVER_LIMIT
    val feel = rememberFeel(ui.sounds, ui.haptics, live = animate)
    LaunchedEffect(ui.step) {
        when (ui.step) {
            GateStep.ADMITTED -> feel.both(Cue.UNHOOK, Buzz.GOOD)
            GateStep.WALKED_AWAY -> feel.both(Cue.WALK_AWAY, Buzz.GOOD)
            GateStep.LEFT -> if (ui.keptWord) feel.both(Cue.WALK_AWAY, Buzz.GOOD) else feel.both(Cue.DENIED, Buzz.BAD)
            GateStep.TIMES_UP, GateStep.OVER_LIMIT, GateStep.LOCKED -> feel.both(Cue.DENIED, Buzz.BAD)
            else -> Unit
        }
    }
    // Feel the wait: a light tick each second the rope stays up.
    LaunchedEffect(ui.waitLeft) {
        if (ui.step == GateStep.WAITING && ui.waitLeft > 0) feel.buzz(Buzz.TICK)
    }
    SpotlightBackdrop(glow = glow) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .imePadding()
                .padding(horizontal = 22.dp, vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            VenueBar(ui)
            // The middle scrolls if it has to, so the way out at the bottom is never pushed off screen.
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .heightIn(min = maxHeight),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceEvenly,
                ) {
                    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                        // While typing a custom excuse the keyboard needs the room, so the bouncer steps aside.
                        AnimatedVisibility(visible = !(writing && ui.step == GateStep.EXCUSE)) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Box(Modifier.fillMaxWidth().height(222.dp), contentAlignment = Alignment.TopCenter) {
                                    PersonaPortrait(ui.persona, 160.dp, breathe = animate)
                                    VelvetRope(
                                        open = ui.step == GateStep.ADMITTED,
                                        locked = padlock,
                                        modifier = Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(92.dp),
                                    )
                                }
                                // The padlock hangs below the rope; give it room above the name.
                                if (padlock) Spacer(Modifier.height(16.dp))
                                Text(
                                    ui.persona.displayName.uppercase() + " · " + ui.persona.title.uppercase(),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Velvet.Brass,
                                    letterSpacing = 2.sp,
                                )
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        SpeechBubble(
                            ui.line,
                            Modifier.fillMaxWidth(),
                            typewriter = animate,
                            tailCentered = true,
                            textAlign = TextAlign.Center,
                        )
                    }
                    AnimatedContent(
                        targetState = ui.step,
                        transitionSpec = { (fadeIn(tween(280)) + slideInVertically(tween(320)) { it / 5 }) togetherWith fadeOut(tween(140)) },
                        label = "gateStep",
                    ) { step ->
                        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                            when (step) {
                                GateStep.EXCUSE -> ExcuseStep(ui, actions, writing) { writing = it }
                                GateStep.MINUTES -> MinutesStep(ui, actions)
                                GateStep.OFFER -> OfferStep(ui, actions)
                                GateStep.WAITING -> WaitingStep(ui, actions)
                                GateStep.ADMITTED -> AdmittedStep(ui)
                                GateStep.WALKED_AWAY -> WalkedAwayStep(ui, actions, animate)
                                GateStep.TIMES_UP -> TimesUpStep(ui, actions, animate)
                                GateStep.LEFT -> LeftStep(ui, actions, animate)
                                GateStep.OVER_LIMIT -> OverLimitStep(ui, actions, animate)
                                GateStep.LOCKED -> LockedStep(ui, animate)
                            }
                        }
                    }
                }
            }
            AnimatedVisibility(
                visible = ui.step in WALKABLE,
                enter = fadeIn(tween(240)),
                exit = fadeOut(tween(120)) + shrinkVertically(tween(200)),
            ) {
                Column(Modifier.fillMaxWidth().padding(top = 14.dp, bottom = 6.dp)) {
                    HeroExitButton(
                        title = "Walk away",
                        subtitle = walkAwaySubtitle(ui),
                        onClick = actions::walkAway,
                        animate = animate,
                    )
                }
            }
        }
    }
}

private val WALKABLE = setOf(GateStep.EXCUSE, GateStep.MINUTES, GateStep.OFFER, GateStep.WAITING, GateStep.OVER_LIMIT, GateStep.LOCKED)

private fun walkAwaySubtitle(ui: GateUi): String {
    val nod = when (ui.persona) {
        Persona.BIG_MO -> "Big Mo respects that"
        Persona.NANA -> "Nana's proud of you"
        Persona.SARGE -> "Sarge approves"
        Persona.AMBROSE -> "Ambrose approves"
    }
    return if (ui.walkAwayReward > 0) "+${ui.walkAwayReward} trust · $nod" else "Never mind. $nod"
}

@Composable
private fun VenueBar(ui: GateUi) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        AppIcon(ui.appIcon, ui.appLabel, 34.dp)
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f)) {
            Text("TONIGHT AT THE DOOR OF", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint, letterSpacing = 1.5.sp)
            Text(ui.appLabel, style = MaterialTheme.typography.titleMedium, color = Velvet.Text, fontWeight = FontWeight.SemiBold, maxLines = 1)
        }
        TierPill(ui.tier)
    }
}

@Composable
private fun StepTitle(text: String, sub: String? = null) {
    Text(text, style = MaterialTheme.typography.headlineSmall, color = Velvet.Text, textAlign = TextAlign.Center)
    if (sub != null) {
        Spacer(Modifier.height(4.dp))
        Text(sub, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim, textAlign = TextAlign.Center)
    }
    Spacer(Modifier.height(14.dp))
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ExcuseStep(ui: GateUi, actions: GateActions, writing: Boolean, onWriting: (Boolean) -> Unit) {
    if (writing) {
        StepTitle("In your own words", "Short and honest. It goes in your Excuse Book: ${ExcuseBook.CAPACITY} fit, the oldest gets torn out.")
        CustomExcuseField(onSubmit = { actions.pickExcuse(Excuses.custom(it)) })
        GhostButton("Back to the usual excuses", onClick = { onWriting(false) })
        return
    }
    StepTitle(ui.prompt, "Pick your excuse. ${ui.persona.displayName} remembers every one.")
    FlowRow(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        ui.excuses.forEach { choice ->
            TicketChip(
                choice.excuse.label,
                selected = false,
                onClick = { actions.pickExcuse(choice.excuse) },
                badge = if (choice.todayCount > 0) "×${choice.todayCount}" else null,
                dashed = choice.saved,
            )
        }
        TicketChip("Something else…", selected = false, onClick = { onWriting(true) })
    }
}

@Composable
private fun CustomExcuseField(onSubmit: (String) -> Unit) {
    var text by remember { mutableStateOf("") }
    val focus = remember { FocusRequester() }
    val shape = RoundedCornerShape(16.dp)
    val submit = { if (text.isNotBlank()) onSubmit(text) }
    Row(
        Modifier
            .padding(top = 12.dp)
            .fillMaxWidth()
            .clip(shape)
            .background(Velvet.Surface2)
            .border(1.dp, Velvet.Brass.copy(alpha = 0.6f), shape)
            .padding(start = 16.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.weight(1f)) {
            if (text.isEmpty()) Text("Be honest…", style = MaterialTheme.typography.bodyLarge, color = Velvet.TextFaint)
            BasicTextField(
                value = text,
                onValueChange = { if (it.length <= 40) text = it },
                singleLine = true,
                textStyle = MaterialTheme.typography.bodyLarge.copy(color = Velvet.Text),
                cursorBrush = SolidColor(Velvet.Brass),
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { submit() }),
                modifier = Modifier.fillMaxWidth().focusRequester(focus),
            )
        }
        Text(
            "SAY IT",
            fontFamily = Anton,
            fontSize = 15.sp,
            letterSpacing = 1.sp,
            color = if (text.isBlank()) Velvet.TextFaint else Velvet.Night,
            modifier = Modifier
                .clip(RoundedCornerShape(12.dp))
                .background(if (text.isBlank()) Velvet.Outline else Velvet.Brass)
                .clickable(enabled = text.isNotBlank()) { submit() }
                .padding(horizontal = 14.dp, vertical = 10.dp),
        )
    }
    LaunchedEffect(Unit) { runCatching { focus.requestFocus() } }
}

@Composable
private fun MinutesStep(ui: GateUi, actions: GateActions) {
    StepTitle(ui.prompt)
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Negotiator.CHOICES.forEach { minutes ->
            MinuteTicket(minutes, Modifier.weight(1f)) { actions.pickMinutes(minutes) }
        }
    }
    if (ui.busyVisit) {
        DoorNote("!", "${ordinal(ui.entriesToday + 1)} visit today · going in costs ${Trust.signed(TrustEvent.BUSY_DAY.delta)} trust", Velvet.Amber)
    }
    LimitNote(ui)
    ui.bookNote?.let { DoorNote("✂", it, Velvet.Brass) }
}

@Composable
private fun LimitNote(ui: GateUi) {
    val limit = ui.dailyLimit ?: return
    val left = ui.limitLeft ?: return
    DoorNote("≤", "Daily limit · $left of $limit min left today", Velvet.Brass)
}

/** A small aside under the choices, such as "Big Mo tore out “X” to make room." */
@Composable
private fun DoorNote(mark: String, text: String, color: Color) {
    Spacer(Modifier.height(12.dp))
    Row(
        Modifier
            .clip(RoundedCornerShape(12.dp))
            .background(color.copy(alpha = 0.12f))
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(mark, color = color, fontSize = 15.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.width(8.dp))
        Text(text, style = MaterialTheme.typography.bodySmall, color = color)
    }
}

@Composable
private fun MinuteTicket(minutes: Int, modifier: Modifier, onClick: () -> Unit) {
    val shape = TicketShape(notch = 7.dp, corner = 12.dp, notchAt = 0.62f)
    Column(
        modifier
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Velvet.Surface2, Velvet.Surface)))
            .border(1.5.dp, Brush.verticalGradient(listOf(Velvet.BrassLight, Velvet.BrassDark)), shape)
            .clickable(onClick = onClick)
            .padding(vertical = 14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("$minutes", fontFamily = Anton, fontSize = 34.sp, color = Velvet.BrassLight)
        Text("MIN", style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim, letterSpacing = 2.sp)
    }
}

@Composable
private fun OfferStep(ui: GateUi, actions: GateActions) {
    Text("COUNTER-OFFER", style = MaterialTheme.typography.labelLarge, color = Velvet.Brass, letterSpacing = 3.sp)
    Row(verticalAlignment = Alignment.Bottom) {
        Text(
            "${ui.requested}",
            fontFamily = Anton,
            fontSize = 40.sp,
            color = Velvet.TextFaint,
            textDecoration = TextDecoration.LineThrough,
            modifier = Modifier.padding(bottom = 8.dp),
        )
        Spacer(Modifier.width(16.dp))
        Text("${ui.offer}", fontFamily = Anton, fontSize = 76.sp, color = Velvet.BrassLight)
        Text(" MIN", fontFamily = Anton, fontSize = 24.sp, color = Velvet.Brass, modifier = Modifier.padding(bottom = 14.dp))
    }
    Spacer(Modifier.height(8.dp))
    SecondaryButton("Deal · ${ui.offer} min", onClick = actions::acceptOffer, modifier = Modifier.fillMaxWidth())
    GhostButton("Push for ${ui.pushFor} min  ·  ${Trust.signed(TrustEvent.PUSHED.delta)} trust, longer wait", onClick = actions::push, color = Velvet.TextFaint)
    LimitNote(ui)
}

@Composable
private fun OverLimitStep(ui: GateUi, actions: GateActions, animate: Boolean) {
    NeonSign("LIMIT REACHED", color = Velvet.Amber, fontSize = 44.sp, flicker = animate)
    Spacer(Modifier.height(8.dp))
    Text(
        "${ui.dailyLimit ?: 0} min of ${ui.appLabel} a day. You've had them all.",
        style = MaterialTheme.typography.bodyLarge,
        color = Velvet.Text,
        textAlign = TextAlign.Center,
    )
    Spacer(Modifier.height(10.dp))
    GlowMeter(progress = 1f, color = Velvet.Amber, modifier = Modifier.fillMaxWidth().height(8.dp))
    Spacer(Modifier.height(6.dp))
    Text("The limit resets at midnight.", style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint)
    Spacer(Modifier.height(12.dp))
    GhostButton(
        "Push in for ${DailyLimit.PUSH_PAST} min  ·  ${Trust.signed(TrustEvent.PUSHED.delta)} trust, longer wait",
        onClick = actions::pushPastLimit,
        color = Velvet.TextFaint,
    )
}

@Composable
private fun LockedStep(ui: GateUi, animate: Boolean) {
    NeonSign("LOCKED DOWN", color = Velvet.Danger, fontSize = 46.sp, flicker = animate)
    Spacer(Modifier.height(6.dp))
    Row(verticalAlignment = Alignment.Bottom) {
        Text(ui.lockdownLeft, fontFamily = Anton, fontSize = 52.sp, color = Velvet.Text)
        Text(" LEFT", fontFamily = Anton, fontSize = 20.sp, color = Velvet.TextDim, modifier = Modifier.padding(bottom = 10.dp))
    }
    Text("The door opens again at ${ui.lockdownEnds}.", style = MaterialTheme.typography.bodyLarge, color = Velvet.Text, textAlign = TextAlign.Center)
    Spacer(Modifier.height(10.dp))
    Text(
        "Every app on your guest list is shut. You set this. Ending it early, from the Bouncer app, costs\u00A0${Trust.signed(TrustEvent.LOCKDOWN_BROKEN.delta)}\u00A0trust.",
        style = MaterialTheme.typography.bodySmall,
        color = Velvet.TextFaint,
        textAlign = TextAlign.Center,
    )
}

@Composable
private fun WaitingStep(ui: GateUi, actions: GateActions) {
    CountdownRing(ui.waitLeft, ui.waitTotal, Modifier.size(150.dp))
    Spacer(Modifier.height(12.dp))
    Text("THE ROPE OPENS IN ${ui.waitLeft}s", style = MaterialTheme.typography.labelLarge, color = Velvet.TextDim, letterSpacing = 2.sp)
    Spacer(Modifier.height(4.dp))
    Text(
        "Visit ${ui.entriesToday + 1} today. Every visit makes the line longer.",
        style = MaterialTheme.typography.bodySmall,
        color = Velvet.TextFaint,
        textAlign = TextAlign.Center,
    )
    ui.fact?.let {
        Spacer(Modifier.height(14.dp))
        ResearchSlip(it)
    }
}

@Composable
fun CountdownRing(left: Int, total: Int, modifier: Modifier = Modifier) {
    val target = if (total <= 0) 0f else left.toFloat() / total
    val fraction by animateFloatAsState(target, tween(950, easing = LinearEasing), label = "ring")
    Box(modifier, contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = size.minDimension * 0.07f
            val inset = stroke / 2f + 4f
            val arcSize = Size(size.width - inset * 2, size.height - inset * 2)
            drawCircle(Velvet.Brass.copy(alpha = 0.08f), radius = size.minDimension / 2f - inset)
            drawArc(Velvet.Outline, 0f, 360f, false, Offset(inset, inset), arcSize, style = Stroke(stroke))
            drawArc(
                Brush.sweepGradient(listOf(Velvet.BrassDark, Velvet.BrassLight, Velvet.NeonPink, Velvet.BrassDark)),
                -90f, 360f * fraction, false, Offset(inset, inset), arcSize,
                style = Stroke(stroke, cap = StrokeCap.Round),
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$left", fontFamily = Anton, fontSize = 54.sp, color = Velvet.Text)
            Text("SECONDS", style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim, letterSpacing = 2.sp)
        }
    }
}

@Composable
private fun AdmittedStep(ui: GateUi) {
    AdmitTicket(ui.appLabel, ui.ticketMinutes, ui.validUntil, ui.serial, Modifier.fillMaxWidth())
    Spacer(Modifier.height(14.dp))
    Text("Opening ${ui.appLabel}…", style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim)
    Spacer(Modifier.height(18.dp))
}

@Composable
private fun WalkedAwayStep(ui: GateUi, actions: GateActions, animate: Boolean) {
    NeonSign("WALKED AWAY", color = Velvet.Mint, fontSize = 46.sp, flicker = animate)
    Spacer(Modifier.height(10.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        BrassTag(if (ui.trustDelta > 0) "+${ui.trustDelta} TRUST" else "TODAY'S TRUST MAXED")
        if (ui.walkAwaysToday > 0) BrassTag("${ordinal(ui.walkAwaysToday).uppercase()} TODAY")
    }
    Spacer(Modifier.height(12.dp))
    Text(
        "${ui.appLabel} will still be there. Go be somewhere else.",
        style = MaterialTheme.typography.bodyMedium,
        color = Velvet.TextDim,
        textAlign = TextAlign.Center,
    )
    ui.fact?.let {
        Spacer(Modifier.height(14.dp))
        ResearchSlip(it)
    }
    Spacer(Modifier.height(18.dp))
    PrimaryButton("Back to my life", onClick = actions::done, modifier = Modifier.fillMaxWidth())
    Spacer(Modifier.height(12.dp))
}

@Composable
private fun TimesUpStep(ui: GateUi, actions: GateActions, animate: Boolean) {
    NeonSign("TIME'S UP", color = Velvet.Amber, fontSize = 54.sp, flicker = animate)
    Spacer(Modifier.height(6.dp))
    Text(
        "You promised ${ui.promisedMinutes} min" + (ui.promisedExcuse?.let { " for “$it”" } ?: "") + ".",
        style = MaterialTheme.typography.bodyLarge,
        color = Velvet.Text,
        textAlign = TextAlign.Center,
    )
    Spacer(Modifier.height(14.dp))
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text("Leave in time to keep your word", style = MaterialTheme.typography.labelLarge, color = Velvet.TextDim, modifier = Modifier.weight(1f))
        Text("0:%02d".format(ui.graceLeft.coerceIn(0, 59)), fontFamily = Anton, fontSize = 22.sp, color = Velvet.Amber)
    }
    Spacer(Modifier.height(6.dp))
    GlowMeter(
        progress = if (ui.graceTotal == 0) 0f else ui.graceLeft.toFloat() / ui.graceTotal,
        color = Velvet.Amber,
        modifier = Modifier.fillMaxWidth().height(8.dp),
    )
    Spacer(Modifier.height(22.dp))
    HeroExitButton(
        title = "I'm out",
        subtitle = if (ui.graceLeft > 0) "Keep your word · skip the ${Trust.signed(TrustEvent.PROMISE_BROKEN.delta)}" else "Better late than never",
        onClick = actions::leaveNow,
        animate = animate,
    )
    if (ui.canExtend) {
        Spacer(Modifier.height(4.dp))
        GhostButton("2 more minutes  ·  ${Trust.signed(TrustEvent.EXTENDED.delta)} trust", onClick = actions::extend, color = Velvet.Amber)
    }
    Spacer(Modifier.height(12.dp))
}

@Composable
private fun LeftStep(ui: GateUi, actions: GateActions, animate: Boolean) {
    NeonSign(
        if (ui.keptWord) "KEPT YOUR WORD" else "TOO LATE",
        color = if (ui.keptWord) Velvet.Mint else Velvet.Danger,
        fontSize = 40.sp,
        flicker = animate,
    )
    Spacer(Modifier.height(10.dp))
    if (ui.trustDelta != 0) BrassTag("${Trust.signed(ui.trustDelta)} TRUST")
    Spacer(Modifier.height(18.dp))
    PrimaryButton("Done", onClick = actions::done, modifier = Modifier.fillMaxWidth())
    Spacer(Modifier.height(12.dp))
}
