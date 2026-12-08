package com.velvetrope.app

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.velvetrope.app.data.AppItem
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.StatusCard
import com.velvetrope.app.ui.gate.ExcuseChoice
import com.velvetrope.app.ui.gate.GateActions
import com.velvetrope.app.ui.gate.GateScreen
import com.velvetrope.app.ui.gate.GateStep
import com.velvetrope.app.ui.gate.GateUi
import com.velvetrope.app.ui.home.HomeScreen
import com.velvetrope.app.ui.home.TodayStats
import com.velvetrope.app.ui.onboarding.OnboardingFlow
import com.velvetrope.app.ui.settings.SettingsScreen
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.VelvetTheme
import com.velvetrope.app.ui.wrapped.WrapPoster
import com.velvetrope.core.DoorEngine
import com.velvetrope.core.DoorMode
import com.velvetrope.core.DoorState
import com.velvetrope.core.Excuses
import com.velvetrope.core.Persona
import com.velvetrope.core.Tier
import com.velvetrope.core.WeeklyWrap
import org.junit.Rule
import org.junit.Test
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

class ScreenshotTest {
    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_6, theme = "android:Theme.Material.NoActionBar")

    private val zone = ZoneOffset.UTC
    private val engine = DoorEngine(zone)
    private fun at(day: Int, hour: Int, minute: Int = 0) =
        LocalDateTime.of(2026, 12, day, hour, minute).toInstant(zone).toEpochMilli()

    private val now = at(8, 22, 30)
    private val tiktok = "com.zhiliaoapp.musically"
    private val insta = "com.instagram.android"
    private val youtube = "com.google.android.youtube"
    private val labels = mapOf(tiktok to "TikTok", insta to "Instagram", youtube to "YouTube", "com.reddit.frontpage" to "Reddit")
    private val time = DateTimeFormatter.ofPattern("h:mm a")
    private fun fmt(millis: Long) = time.format(java.time.Instant.ofEpochMilli(millis).atZone(zone))

    /** A believable week of door history. */
    private val history: DoorState = run {
        var s = DoorState(onboarded = true, persona = Persona.BIG_MO, guestList = setOf(tiktok, insta, youtube, "com.reddit.frontpage"))
        for (day in 2..8) {
            s = engine.enter(s, tiktok, Excuses.BORED, 10, 10, pushed = false, now = at(day, 20))
            s = engine.onExpiry(s, tiktok, stillInside = day % 3 != 0, now = at(day, 20, 10)).state
            if (s.passes[tiktok]?.timesUpShown == true) s = engine.leaveAfterTimesUp(s, tiktok, at(day, 20, 10))
            s = engine.walkAway(s, insta, Excuses.CHECKING, at(day, 21))
            if (day % 2 == 0) s = engine.enter(s, insta, Excuses.REPLYING, 5, 5, pushed = false, now = at(day, 21, 30))
            if (day % 2 == 0) s = engine.onExpiry(s, insta, stillInside = false, now = at(day, 21, 35)).state
        }
        s = engine.enter(s, youtube, Excuses.custom("Just one video"), 20, 20, pushed = true, now = at(8, 22))
        s = engine.backDoor(s, "com.reddit.frontpage", at(8, 22, 20))
        s
    }

    private fun shot(name: String, content: @Composable () -> Unit) =
        paparazzi.snapshot(name) { VelvetTheme { content() } }

    private val gateBase = GateUi(
        persona = Persona.BIG_MO,
        appLabel = "TikTok",
        tier = Tier.REGULAR,
        line = "Hold up. This is TikTok. You got a reason?",
        prompt = "Give me one good reason.",
        excuses = Excuses.presets.map { ExcuseChoice(it, if (it == Excuses.BORED) 3 else 0) } +
            ExcuseChoice(Excuses.custom("Just one video"), 1),
        entriesToday = 2,
        walkAwaysToday = 1,
    )

    @Test fun gate_excuse() = shot("gate_excuse") { GateScreen(gateBase, GateActions.None, animate = false) }

    @Test fun gate_minutes() = shot("gate_minutes") {
        GateScreen(
            gateBase.copy(
                step = GateStep.MINUTES,
                excuse = Excuses.BORED,
                line = "\"I'm bored\" again? That's the 4th time today.",
                prompt = "How many minutes are we talking?",
            ),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_offer() = shot("gate_offer") {
        GateScreen(
            gateBase.copy(step = GateStep.OFFER, excuse = Excuses.BORED, requested = 20, offer = 5, line = "20? Nah. I'll give you 5."),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_waiting() = shot("gate_waiting") {
        GateScreen(
            gateBase.copy(step = GateStep.WAITING, waitTotal = 30, waitLeft = 18, line = "Rope opens when I say it opens."),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_admitted() = shot("gate_admitted") {
        GateScreen(
            gateBase.copy(step = GateStep.ADMITTED, ticketMinutes = 5, validUntil = "10:35 PM", serial = "0042", line = "In you go. 5 minutes."),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_walked_away() = shot("gate_walked_away") {
        GateScreen(
            gateBase.copy(step = GateStep.WALKED_AWAY, trustDelta = 4, walkAwaysToday = 2, line = "Respect. Not everybody walks away."),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_times_up() = shot("gate_times_up") {
        GateScreen(
            gateBase.copy(
                persona = Persona.NANA,
                step = GateStep.TIMES_UP,
                line = "That's your 10 minutes, sweetheart. Off you pop.",
                promisedMinutes = 10,
                promisedExcuse = "I'm bored",
                graceLeft = 42,
            ),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_sarge_blacklisted() = shot("gate_sarge_blacklisted") {
        GateScreen(
            gateBase.copy(persona = Persona.SARGE, tier = Tier.BLACKLISTED, appLabel = "Instagram", line = "YOU AGAIN? DROP AND GIVE ME A REASON!"),
            GateActions.None, animate = false,
        )
    }

    @Test fun home() = shot("home") {
        HomeScreen(
            state = history,
            perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = false),
            greeting = "Quiet night so far.",
            today = TodayStats.of(engine, history, now),
            wrap = WeeklyWrap.compute(history, now, history.persona),
            appLabel = { labels[it] ?: it },
            appIcon = { null },
            formatTime = ::fmt,
            onWrapped = {}, onGuests = {}, onSettings = {}, onFix = {},
            animate = false,
        )
    }

    @Test fun home_unstaffed() = shot("home_unstaffed") {
        HomeScreen(
            state = DoorState(onboarded = true, persona = Persona.AMBROSE, guestList = setOf(tiktok, insta)),
            perms = PermissionStatus(),
            greeting = "The door is attended, sir. Mostly.",
            today = TodayStats(0, 0, 0, emptyList()),
            wrap = WeeklyWrap.compute(DoorState(), now, Persona.AMBROSE),
            appLabel = { labels[it] ?: it },
            appIcon = { null },
            formatTime = ::fmt,
            onWrapped = {}, onGuests = {}, onSettings = {}, onFix = {},
            animate = false,
        )
    }

    @Test fun wrapped_poster() = shot("wrapped_poster") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp)) {
                WrapPoster(WeeklyWrap.compute(history, now, history.persona), history.persona, "TikTok", "Dec 1 – Dec 8")
            }
        }
    }

    private val sampleApps = listOf(
        AppItem(insta, "Instagram", null), AppItem("com.reddit.frontpage", "Reddit", null),
        AppItem(tiktok, "TikTok", null), AppItem(youtube, "YouTube", null),
        AppItem("com.android.chrome", "Chrome", null), AppItem("com.google.android.gm", "Gmail", null),
        AppItem("com.spotify.music", "Spotify", null), AppItem("com.whatsapp", "WhatsApp", null),
    )

    private fun onboarding(page: Int, mode: DoorMode = DoorMode.MAIN, perms: PermissionStatus = PermissionStatus()) = shot("onboarding_$page" + if (mode == DoorMode.BANK_SAFE) "_bank" else "") {
        OnboardingFlow(
            page = page, onPage = {},
            persona = Persona.NANA, onPersona = {},
            apps = sampleApps, guestList = setOf(insta, tiktok, youtube, "com.reddit.frontpage"), onToggleApp = {},
            doorMode = mode, onDoorMode = {},
            perms = perms, onGrant = {}, onFinish = {},
            animate = false,
        )
    }

    @Test fun onboarding_intro() = onboarding(0)
    @Test fun onboarding_persona() = onboarding(1)
    @Test fun onboarding_guests() = onboarding(2)
    @Test fun onboarding_door() = onboarding(3, perms = PermissionStatus(usage = true))
    @Test fun onboarding_door_bank() = onboarding(3, DoorMode.BANK_SAFE, PermissionStatus(usage = true, overlay = true, notifications = true))

    @Test fun settings() = shot("settings") {
        SettingsScreen(
            state = history,
            perms = PermissionStatus(usage = true, overlay = true, notifications = false, battery = false),
            version = "0.1.0",
            onBack = {}, onPersona = {}, onDoorMode = {}, onGrant = {}, onGuests = {},
        )
    }

    @Test fun cast() = shot("cast") {
        SpotlightBackdrop {
            Column(
                Modifier.fillMaxSize().systemBarsPadding().padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Persona.entries.forEach { PersonaPortrait(it, 76.dp) }
                }
                Persona.entries.forEach {
                    Text("${it.displayName} · ${it.title}", style = MaterialTheme.typography.titleMedium, color = Velvet.Text)
                }
                Tier.entries.forEach { tier -> StatusCard(tier.minScore + 5, Modifier.padding(horizontal = 30.dp)) }
            }
        }
    }
}
