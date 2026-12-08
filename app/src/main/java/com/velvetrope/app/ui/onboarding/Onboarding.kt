package com.velvetrope.app.ui.onboarding

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.data.AppItem
import com.velvetrope.app.ui.PermissionKind
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.components.AppRow
import com.velvetrope.app.ui.components.DoorModeCard
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PermissionChecklist
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.components.SpeechBubble
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.VelvetRope
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorMode
import com.velvetrope.core.LineBook
import com.velvetrope.core.LineVars
import com.velvetrope.core.Persona
import com.velvetrope.core.Situation

const val ONBOARDING_PAGES = 4

@Composable
fun OnboardingFlow(
    page: Int,
    onPage: (Int) -> Unit,
    persona: Persona,
    onPersona: (Persona) -> Unit,
    apps: List<AppItem>,
    guestList: Set<String>,
    onToggleApp: (String) -> Unit,
    doorMode: DoorMode,
    onDoorMode: (DoorMode) -> Unit,
    perms: PermissionStatus,
    onGrant: (PermissionKind) -> Unit,
    onFinish: () -> Unit,
    animate: Boolean = true,
) {
    SpotlightBackdrop(curtains = page == 0) {
        Column(Modifier.fillMaxSize().systemBarsPadding().padding(horizontal = 22.dp, vertical = 12.dp)) {
            PageDots(page)
            AnimatedContent(
                targetState = page,
                transitionSpec = {
                    val dir = if (targetState > initialState) 1 else -1
                    (slideInHorizontally(tween(320)) { it / 4 * dir } + fadeIn(tween(320))) togetherWith
                        (slideOutHorizontally(tween(240)) { -it / 4 * dir } + fadeOut(tween(200)))
                },
                modifier = Modifier.weight(1f),
                label = "onboarding",
            ) { p ->
                Column(Modifier.fillMaxSize()) {
                    when (p) {
                        0 -> IntroPage(animate) { onPage(1) }
                        1 -> PersonaPage(persona, onPersona, animate) { onPage(2) }
                        2 -> GuestPage(apps, guestList, onToggleApp) { onPage(3) }
                        else -> DoorPage(doorMode, onDoorMode, perms, onGrant, onFinish)
                    }
                }
            }
        }
    }
}

@Composable
private fun PageDots(page: Int) {
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), horizontalArrangement = Arrangement.Center) {
        repeat(ONBOARDING_PAGES) { i ->
            Box(
                Modifier
                    .padding(horizontal = 4.dp)
                    .height(6.dp)
                    .width(if (i == page) 26.dp else 6.dp)
                    .clip(RoundedCornerShape(50))
                    .background(if (i <= page) Velvet.Brass else Velvet.Outline),
            )
        }
    }
}

@Composable
private fun ColumnScope.IntroPage(animate: Boolean, onNext: () -> Unit) {
    Spacer(Modifier.weight(0.6f))
    Text(
        "THE APP WITH A BOUNCER",
        style = MaterialTheme.typography.labelLarge,
        color = Velvet.Brass,
        letterSpacing = 4.sp,
        modifier = Modifier.align(Alignment.CenterHorizontally),
    )
    Spacer(Modifier.height(6.dp))
    NeonSign("VELVET\nROPE", fontSize = 74.sp, flicker = animate, modifier = Modifier.fillMaxWidth())
    VelvetRope(open = false, modifier = Modifier.fillMaxWidth().height(96.dp))
    Spacer(Modifier.height(18.dp))
    HouseRule("1", "Give a reason", "Before TikTok or Instagram opens, the bouncer wants an excuse. He remembers every one.")
    HouseRule("2", "Keep your word", "Ask for 5 minutes, leave in 5. Earn trust, climb from Regular to VIP to Legend.")
    HouseRule("3", "Earn the short line", "Sneak in, overstay or keep coming back, and the line gets longer.")
    Spacer(Modifier.weight(1f))
    PrimaryButton("Get in line", onClick = onNext, modifier = Modifier.fillMaxWidth())
    Spacer(Modifier.height(4.dp))
    Text(
        "No AI. No account. No internet. Everything stays on your phone.",
        style = MaterialTheme.typography.bodySmall,
        color = Velvet.TextFaint,
        textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
    )
}

@Composable
private fun HouseRule(number: String, title: String, body: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 7.dp)) {
        Box(
            Modifier
                .size(34.dp)
                .clip(CircleShape)
                .background(Velvet.brassBrush),
            contentAlignment = Alignment.Center,
        ) {
            Text(number, fontFamily = Anton, fontSize = 18.sp, color = Velvet.Night)
        }
        Spacer(Modifier.width(14.dp))
        Column {
            Text(title, style = MaterialTheme.typography.titleMedium, color = Velvet.Text, fontWeight = FontWeight.Bold)
            Text(body, style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim)
        }
    }
}

@Composable
private fun PageTitle(title: String, sub: String) {
    Spacer(Modifier.height(12.dp))
    Text(title.uppercase(), style = MaterialTheme.typography.headlineMedium, color = Velvet.Text)
    Spacer(Modifier.height(4.dp))
    Text(sub, style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim)
    Spacer(Modifier.height(18.dp))
}

@Composable
private fun ColumnScope.PersonaPage(persona: Persona, onPersona: (Persona) -> Unit, animate: Boolean, onNext: () -> Unit) {
    PageTitle("Pick your bouncer", "Same rules. Different attitude. You can switch later.")
    Persona.entries.chunked(2).forEach { row ->
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            row.forEach { p -> PersonaCard(p, p == persona, Modifier.weight(1f)) { onPersona(p) } }
        }
        Spacer(Modifier.height(12.dp))
    }
    Spacer(Modifier.height(4.dp))
    SpeechBubble(
        LineBook.lines(persona, Situation.GREETING).let { it.getOrElse(1) { _ -> it.first() } }.let { LineBook.render(it, LineVars(app = "TikTok")) },
        Modifier.fillMaxWidth(),
        typewriter = animate,
        tailCentered = true,
        textAlign = TextAlign.Center,
    )
    Spacer(Modifier.weight(1f))
    PrimaryButton("Hire ${persona.displayName}", onClick = onNext, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun PersonaCard(persona: Persona, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val shape = RoundedCornerShape(22.dp)
    Column(
        modifier
            .clip(shape)
            .background(
                if (selected) Brush.verticalGradient(listOf(Velvet.VelvetDeep, Velvet.Surface2))
                else Brush.verticalGradient(listOf(Velvet.Surface2, Velvet.Surface)),
            )
            .border(if (selected) 2.dp else 1.dp, if (selected) Velvet.Brass else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        PersonaPortrait(persona, 78.dp)
        Spacer(Modifier.height(10.dp))
        Text(persona.displayName.uppercase(), fontFamily = Anton, fontSize = 20.sp, color = if (selected) Velvet.BrassLight else Velvet.Text)
        Text(persona.title, style = MaterialTheme.typography.labelMedium, color = Velvet.Brass, textAlign = TextAlign.Center)
        Spacer(Modifier.height(4.dp))
        Text(persona.tagline, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim, textAlign = TextAlign.Center, minLines = 2)
    }
}

@Composable
private fun ColumnScope.GuestPage(apps: List<AppItem>, guestList: Set<String>, onToggle: (String) -> Unit, onNext: () -> Unit) {
    PageTitle("Who needs a bouncer?", "Pick the apps that eat your evenings. The usual suspects are ticked.")
    if (apps.isEmpty()) {
        Text("Looking around your phone…", style = MaterialTheme.typography.bodyMedium, color = Velvet.TextFaint)
        Spacer(Modifier.weight(1f))
    } else {
        LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            items(apps, key = { it.pkg }) { app ->
                AppRow(app.label, app.icon, app.pkg in guestList, onToggle = { onToggle(app.pkg) })
            }
        }
    }
    Spacer(Modifier.height(12.dp))
    val n = guestList.size
    PrimaryButton(
        if (n == 0) "Pick at least one" else "Guard $n app" + if (n == 1) "" else "s",
        onClick = onNext,
        enabled = n > 0,
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
private fun ColumnScope.DoorPage(
    doorMode: DoorMode,
    onDoorMode: (DoorMode) -> Unit,
    perms: PermissionStatus,
    onGrant: (PermissionKind) -> Unit,
    onFinish: () -> Unit,
) {
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
        PageTitle("How should the door work?", "Pick the main door unless your banking app complains.")
        DoorModeCard(DoorMode.MAIN, doorMode == DoorMode.MAIN, onClick = { onDoorMode(DoorMode.MAIN) })
        Spacer(Modifier.height(10.dp))
        DoorModeCard(DoorMode.BANK_SAFE, doorMode == DoorMode.BANK_SAFE, onClick = { onDoorMode(DoorMode.BANK_SAFE) })
        Spacer(Modifier.height(22.dp))
        Text("WHAT THE BOUNCER NEEDS", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass, letterSpacing = 1.5.sp)
        Spacer(Modifier.height(12.dp))
        PermissionChecklist(perms, doorMode, onGrant)
        Spacer(Modifier.height(16.dp))
        Text(
            "No Accessibility service, ever. That's the part that makes banking apps refuse to open with other blockers.",
            style = MaterialTheme.typography.bodySmall,
            color = Velvet.TextFaint,
        )
    }
    Spacer(Modifier.height(12.dp))
    val ready = perms.doorReady(doorMode)
    PrimaryButton(
        if (ready) "Open the door" else "Allow usage access first",
        onClick = onFinish,
        enabled = perms.usage,
        modifier = Modifier.fillMaxWidth(),
    )
}
