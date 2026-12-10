package com.velvetrope.app

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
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
import com.velvetrope.app.data.Duty
import com.velvetrope.app.ui.book.ExcuseBookScreen
import com.velvetrope.app.ui.hours.DoorHoursScreen
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.StatusCard
import com.velvetrope.app.ui.gate.ExcuseChoice
import com.velvetrope.app.ui.gate.GateActions
import com.velvetrope.app.ui.gate.GateScreen
import com.velvetrope.app.ui.gate.GateStep
import com.velvetrope.app.ui.gate.GateUi
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import com.velvetrope.app.guard.WidgetText
import com.velvetrope.app.ui.components.Curtains
import com.velvetrope.app.ui.guests.GuestListScreen
import com.velvetrope.app.ui.home.HomeScreen
import com.velvetrope.app.ui.home.LockdownCard
import com.velvetrope.app.ui.home.LockdownUi
import com.velvetrope.app.ui.home.TierCeremony
import com.velvetrope.app.ui.home.TodayStats
import com.velvetrope.app.ui.onboarding.OnboardingFlow
import com.velvetrope.app.ui.office.BackOfficeScreen
import com.velvetrope.app.ui.nav.Tab
import com.velvetrope.app.ui.nav.TabBar
import com.velvetrope.app.ui.research.ResearchScreen
import com.velvetrope.app.ui.research.Study
import com.velvetrope.app.ui.research.StudyArt
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.VelvetTheme
import com.velvetrope.app.ui.wrapped.WrapPoster
import com.velvetrope.core.DoorEngine
import com.velvetrope.core.DoorState
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Excuses
import com.velvetrope.core.SavedExcuse
import com.velvetrope.core.Schedule
import com.velvetrope.core.Shift
import com.velvetrope.core.ShiftPresets
import com.velvetrope.core.Persona
import com.velvetrope.core.Tier
import com.velvetrope.core.TierChange
import com.velvetrope.core.WeeklyWrap
import com.velvetrope.core.Insights
import com.velvetrope.core.Session
import com.velvetrope.core.TimeLedger
import com.velvetrope.core.UsageSummary
import com.velvetrope.app.ui.components.EmptyState
import com.velvetrope.app.ui.components.Quiet
import com.velvetrope.app.ui.components.VelvetRope
import com.velvetrope.app.ui.components.quietLine
import com.velvetrope.app.ui.tab.TheTabScreen
import com.velvetrope.app.ui.wrapped.NoticedCard
import com.velvetrope.app.ui.wrapped.WrappedScreen
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import org.junit.Rule
import org.junit.Test
import java.time.LocalDateTime
import java.time.LocalTime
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
        s.copy(
            schedule = Schedule(alwaysOn = false, shifts = listOf(ShiftPresets.EVENINGS, ShiftPresets.WEEKENDS)),
            excuseBook = ExcuseBook.seed(s.events),
            bookSeeded = true,
        )
    }

    private val localNow = LocalDateTime.of(2026, 12, 8, 22, 30)
    private val duty = Duty.of(history.schedule, localNow)
    private val clock: (LocalTime) -> String = { DateTimeFormatter.ofPattern("h:mm a").format(it) }

    /** A full book: "Group chat" was used longest ago, so it's next to go. */
    private val fullBook: List<SavedExcuse> = listOf(
        Excuses.custom("Group chat") to at(3, 19),
        Excuses.custom("Just one video") to at(5, 21),
        Excuses.custom("Checking the score") to at(7, 18),
        Excuses.custom("Just one video") to at(8, 22),
        Excuses.custom("Just one video") to at(8, 22, 10),
    ).fold(emptyList()) { book, (excuse, time) -> ExcuseBook.use(book, excuse, time).book }

    /** What the phone's usage log would show for that week: short TikTok visits, quick Instagram checks, one long YouTube night. */
    private val sessions: List<Session> = buildList {
        for (day in 1..8) {
            add(Session(tiktok, at(day, 20), at(day, 20, if (day % 3 == 0) 12 else 7)))
            if (day % 2 == 0) add(Session(insta, at(day, 21, 30), at(day, 21, 34)))
            add(Session(insta, at(day, 13), at(day, 13, 18)))
        }
        add(Session(youtube, at(8, 22), at(8, 22, 26)))
        add(Session("com.reddit.frontpage", at(8, 22, 20), at(8, 22, 29)))
    }

    private val counted: DoorState = history.copy(
        visitBaseline = mapOf(tiktok to 14, insta to 9, youtube to 18, "com.reddit.frontpage" to 12),
        ledgerSince = at(1, 9),
        weeklyGoalMinutes = 240,
        dailyLimits = mapOf(tiktok to 30, insta to 45),
    )
    private val ledger = TimeLedger.compute(counted, sessions, now, zone)

    private fun shot(name: String, content: @Composable () -> Unit) =
        paparazzi.snapshot(name) { VelvetTheme { content() } }

    /** A tab screen with the bar along the bottom, as the app shows it. */
    @Composable
    private fun WithBar(tab: Tab, content: @Composable () -> Unit) {
        Column(Modifier.fillMaxSize().background(Velvet.Night)) {
            Box(Modifier.weight(1f).fillMaxWidth()) { content() }
            TabBar(tab, onSelect = {})
        }
    }

    private val gateBase = GateUi(
        persona = Persona.BIG_MO,
        appLabel = "TikTok",
        tier = Tier.REGULAR,
        line = "Hold up. This is TikTok. You got a reason?",
        prompt = "Give me one good reason.",
        excuses = Excuses.presets.map { ExcuseChoice(it, if (it == Excuses.BORED) 3 else 0) } +
            ExcuseChoice(Excuses.custom("Just one video"), 1, saved = true) +
            ExcuseChoice(Excuses.custom("Group chat"), 0, saved = true),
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
                bookNote = "Big Mo tore out “Group chat” to make room.",
            ),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_minutes_busy() = shot("gate_minutes_busy") {
        GateScreen(
            gateBase.copy(
                step = GateStep.MINUTES,
                excuse = Excuses.BORED,
                entriesToday = 4,
                busyVisit = true,
                line = "\"I'm bored\" again? That's the 5th time today.",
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
            gateBase.copy(step = GateStep.WAITING, waitTotal = 30, waitLeft = 18, line = "Rope opens when I say it opens.", fact = Study.CHECKING),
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
            gateBase.copy(step = GateStep.WALKED_AWAY, trustDelta = 3, walkAwaysToday = 2, line = "Respect. Not everybody walks away.", fact = Study.PAUSE),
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

    @Test fun gate_over_limit() = shot("gate_over_limit") {
        GateScreen(
            gateBase.copy(
                step = GateStep.OVER_LIMIT,
                dailyLimit = 30,
                limitLeft = 0,
                line = "That's your 30 minutes of TikTok spent. Door's shut till tomorrow.",
            ),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_locked() = shot("gate_locked") {
        GateScreen(
            gateBase.copy(
                persona = Persona.AMBROSE,
                step = GateStep.LOCKED,
                line = "The house is in lockdown, as you requested. I must decline.",
                lockdownEnds = "6:40 PM",
                lockdownLeft = "1h 24m",
            ),
            GateActions.None, animate = false,
        )
    }

    @Test fun gate_offer_limit() = shot("gate_offer_limit") {
        GateScreen(
            gateBase.copy(
                step = GateStep.OFFER, excuse = Excuses.BORED, requested = 20, offer = 8, pushFor = 13,
                dailyLimit = 30, limitLeft = 8, line = "20? Nah. I'll give you 8.",
            ),
            GateActions.None, animate = false,
        )
    }

    @Test fun guests_limits() = shot("guests_limits") {
        GuestListScreen(
            apps = sampleApps,
            guestList = guests,
            onToggle = {},
            onBack = {},
            limits = mapOf(tiktok to 30, insta to 45),
            usedToday = mapOf(tiktok to 17),
            initiallyOpen = tiktok,
        )
    }

    @Test fun home_lockdown() = shot("home_lockdown") {
        HomeScreen(
            state = counted,
            perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = true),
            greeting = "Lockdown's on. Good. I like a quiet door.",
            today = TodayStats.of(engine, counted, now),
            appLabel = { labels[it] ?: it },
            formatTime = ::fmt,
            onFix = {},
            animate = false,
            ledger = ledger,
            lockdown = LockdownUi(left = "1h 24m", ends = "11:54 PM", progress = 0.7f),
        )
    }

    /** The lockdown card with 2h picked, and the log opened up. */
    @Test fun lockdown_cards() = shot("lockdown_cards") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                LockdownCard(null, onStart = {}, onEnd = {}, picked = 2)
                LockdownCard(LockdownUi(left = "45m", ends = "11:15 PM", progress = 0.2f), onStart = {}, onEnd = {})
            }
        }
    }

    @Test fun home_log_open() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 4000))
        shot("home_log_open") {
            HomeScreen(
                state = history,
                perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = true),
                greeting = "Quiet night so far.",
                today = TodayStats.of(engine, history, now),
                appLabel = { labels[it] ?: it },
                formatTime = ::fmt,
                onFix = {},
                animate = false,
                ledger = ledger,
                logOpen = true,
            )
        }
    }

    /** The home-screen widget: a normal week with a goal, and during a lockdown. */
    @Test fun widget() {
        val ctx = paparazzi.context
        val density = ctx.resources.displayMetrics.density
        fun px(dp: Int) = (dp * density).toInt()
        fun card(text: WidgetText): View = paparazzi.inflate<View>(R.layout.widget_bouncer).apply {
            findViewById<TextView>(R.id.widget_title).text = text.title
            findViewById<TextView>(R.id.widget_saved).text = text.saved
            findViewById<TextView>(R.id.widget_caption).text = text.caption
            findViewById<TextView>(R.id.widget_tier).text = text.tier
            findViewById<TextView>(R.id.widget_status).text = text.status
        }
        val normal = WidgetText.of(counted, ledger, now, zone, clock)
        val locked = WidgetText.of(counted.copy(lockdownUntil = now + 84 * 60_000L), ledger.copy(goalMinutes = null), now, zone, clock)
        val empty = WidgetText.of(DoorState(onboarded = true), null, now, zone, clock)
        val wall = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFF2E3A4F.toInt())
            setPadding(px(24), px(48), px(24), px(24))
            addView(card(normal), LinearLayout.LayoutParams(px(330), px(170)))
            addView(card(locked), LinearLayout.LayoutParams(px(330), px(170)).apply { topMargin = px(24) })
            addView(card(empty), LinearLayout.LayoutParams(px(250), px(170)).apply { topMargin = px(24) })
        }
        paparazzi.snapshot(wall, "widget")
    }

    /** Opening night: the curtains part over Home when the app starts. */
    @Test fun curtains() = shot("curtains") {
        Box(Modifier.fillMaxSize()) {
            HomeScreen(
                state = counted,
                perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = true),
                greeting = "Quiet night so far.",
                today = TodayStats.of(engine, counted, now),
                appLabel = { labels[it] ?: it },
                formatTime = ::fmt,
                onFix = {},
                animate = false,
                ledger = ledger,
            )
            Curtains(0.42f, Modifier.fillMaxSize())
        }
    }

    @Test fun curtains_closed() = shot("curtains_closed") {
        Curtains(0f, Modifier.fillMaxSize())
    }

    @Test fun home() = shot("home") {
        WithBar(Tab.DOOR) {
            HomeScreen(
                state = history,
                perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = false),
                greeting = "Quiet night so far.",
                today = TodayStats.of(engine, history, now),
                appLabel = { labels[it] ?: it },
                formatTime = ::fmt,
                onFix = {},
                animate = false,
                ledger = ledger,
            )
        }
    }

    /** The whole Door tab, down to the log, with the bar. */
    @Test fun home_full() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 3000))
        shot("home_full") {
            WithBar(Tab.DOOR) {
                HomeScreen(
                    state = counted,
                    perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = true),
                    greeting = "Quiet night so far.",
                    today = TodayStats(0, 0, 0, emptyList()),
                    appLabel = { labels[it] ?: it },
                    formatTime = ::fmt,
                    onFix = {},
                    animate = false,
                    ledger = ledger,
                )
            }
        }
    }

    @Test fun goal_party() = shot("goal_party") {
        val met = ledger.copy(savedWeek = 134 * 60_000L, goalMinutes = 120)
        HomeScreen(
            state = counted,
            perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = true),
            greeting = "Quiet night so far.",
            today = TodayStats.of(engine, counted, now),
            appLabel = { labels[it] ?: it },
            formatTime = ::fmt,
            onFix = {},
            animate = false,
            ledger = met,
            goalParty = true,
            goalLine = "Goal met. 2 hours back this week. I'll allow a small smile.",
        )
    }

    @Test fun the_tab() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 3600))
        shot("the_tab") {
            WithBar(Tab.TAB) {
                TheTabScreen(ledger, Persona.BIG_MO, "Week of Dec 7", { labels[it] ?: it }, { null }, onGoal = {})
            }
        }
    }

    /** A goal set (ring filling), a day tapped, and both pills opened. */
    @Test fun the_tab_goal_open() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 3600))
        shot("the_tab_goal_open") {
            TheTabScreen(
                ledger.copy(goalMinutes = 240), Persona.BIG_MO, "Week of Dec 7", { labels[it] ?: it }, { null }, onGoal = {},
                goalOpen = true, methodOpen = true, selectedDay = 1,
            )
        }
    }

    @Test fun the_tab_empty() = shot("the_tab_empty") {
        TheTabScreen(
            TimeLedger.compute(DoorState(guestList = setOf(tiktok)), emptyList(), now, zone),
            Persona.SARGE, "Week of Dec 7", { labels[it] ?: it }, { null }, onGoal = {},
        )
    }

    /** The new stanchions: gate size, a close-up, and unhooked. */
    @Test fun rope() = shot("rope") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
                VelvetRope(open = false, modifier = Modifier.fillMaxWidth().height(92.dp))
                VelvetRope(open = false, modifier = Modifier.fillMaxWidth().height(260.dp))
                VelvetRope(open = true, modifier = Modifier.fillMaxWidth().height(160.dp))
            }
        }
    }

    @Test fun empty_states() = shot("empty_states") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                EmptyState(Persona.BIG_MO, "Quiet door", quietLine(Persona.BIG_MO, Quiet.LOG), compact = true)
                EmptyState(Persona.NANA, "The tab is empty", quietLine(Persona.NANA, Quiet.TAB))
                NoticedCard(emptyList(), Persona.AMBROSE, { it }, { "$it:00" })
            }
        }
    }

    @Test fun wrapped_screen() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 4000))
        shot("wrapped_screen") {
            val wrap = WeeklyWrap.compute(counted, now, counted.persona)
            WithBar(Tab.WRAPPED) {
                WrappedScreen(
                    wrap = wrap,
                    persona = counted.persona,
                    dateRange = "Dec 1 – Dec 8",
                    appLabel = { labels[it] ?: it },
                    appIcon = { null },
                    onShare = {},
                    timeBack = TimeLedger.savedBetween(counted, sessions, wrap.from, wrap.to),
                    insights = Insights.of(counted.events, zone, now),
                    formatHour = { h -> clock(LocalTime.of(h, 0)) },
                    youPerDay = 64 * 60_000L,
                )
            }
        }
    }

    /** Large system font: the three "today" tiles must stay the same height. */
    @Test fun home_large_font() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(fontScale = 1.3f))
        shot("home_large_font") {
            HomeScreen(
                state = history,
                perms = PermissionStatus(usage = true, overlay = true, notifications = true, battery = false),
                greeting = "Quiet night so far.",
                today = TodayStats.of(engine, history, now),
                appLabel = { labels[it] ?: it },
                formatTime = ::fmt,
                onFix = {},
                animate = false,
            )
        }
    }

    @Test fun home_unstaffed() = shot("home_unstaffed") {
        HomeScreen(
            state = DoorState(onboarded = true, persona = Persona.AMBROSE, guestList = setOf(tiktok, insta)),
            perms = PermissionStatus(),
            greeting = "The door is attended, sir. Mostly.",
            today = TodayStats(0, 0, 0, emptyList()),
            appLabel = { labels[it] ?: it },
            formatTime = ::fmt,
            onFix = {},
            animate = false,
        )
    }

    @Test fun wrapped_poster() = shot("wrapped_poster") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp)) {
                WrapPoster(WeeklyWrap.compute(history, now, history.persona), history.persona, "Dec 1 – Dec 8", { labels[it] ?: it }, { null })
            }
        }
    }

    @Test fun wrapped_poster_quiet_week() = shot("wrapped_poster_quiet") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp)) {
                WrapPoster(WeeklyWrap.compute(DoorState(), now, Persona.NANA), Persona.NANA, "Dec 1 – Dec 8", { it }, { null })
            }
        }
    }

    @Test fun door_hours() = shot("door_hours") {
        DoorHoursScreen(
            schedule = Schedule(alwaysOn = false, shifts = listOf(ShiftPresets.EVENINGS, Shift(setOf(5), 21 * 60, 60))),
            persona = Persona.BIG_MO,
            now = localNow,
            is24h = false,
            clock = clock,
            onChange = {}, onBack = {},
        )
    }

    /** The whole scrolling page, to check the shift cards and presets below the fold. */
    @Test fun door_hours_full() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 5200))
        shot("door_hours_full") {
            DoorHoursScreen(
                schedule = Schedule(alwaysOn = false, shifts = listOf(ShiftPresets.EVENINGS, Shift(setOf(5), 21 * 60, 60), ShiftPresets.WEEKENDS)),
                persona = Persona.BIG_MO,
                now = localNow,
                is24h = true,
                clock = { Duty.clock24(it) },
                onChange = {}, onBack = {},
            )
        }
    }

    @Test fun excuse_book_empty() = shot("excuse_book_empty") {
        ExcuseBookScreen(book = emptyList(), persona = Persona.AMBROSE, now = now, onForget = {}, onRestore = {}, onWrite = {}, onBack = {}, zone = zone)
    }

    @Test fun door_hours_always() = shot("door_hours_always") {
        DoorHoursScreen(Schedule(), Persona.NANA, localNow, is24h = true, clock = { Duty.clock24(it) }, onChange = {}, onBack = {})
    }

    @Test fun excuse_book_full() = shot("excuse_book_full") {
        ExcuseBookScreen(
            book = fullBook,
            persona = Persona.BIG_MO,
            now = now,
            onForget = {}, onRestore = {}, onWrite = {}, onBack = {},
            zone = zone,
        )
    }

    @Test fun excuse_book_undo() = shot("excuse_book_undo") {
        ExcuseBookScreen(
            book = fullBook.drop(1),
            persona = Persona.SARGE,
            now = now,
            onForget = {}, onRestore = {}, onWrite = {}, onBack = {},
            zone = zone,
            initiallyTorn = fullBook.first(),
        )
    }

    @Test fun launcher_icon() = shot("launcher_icon") {
        Column(
            Modifier.fillMaxSize().background(Color(0xFF2B2B33)).padding(28.dp),
            verticalArrangement = Arrangement.spacedBy(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(28.dp), verticalAlignment = Alignment.CenterVertically) {
                LauncherIcon(CircleShape, 150.dp)
                LauncherIcon(RoundedCornerShape(36.dp), 150.dp)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(24.dp), verticalAlignment = Alignment.Bottom) {
                listOf(CircleShape, RoundedCornerShape(16.dp), CircleShape).forEachIndexed { i, shape ->
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        if (i == 2) ThemedIcon(64.dp) else LauncherIcon(shape, 64.dp)
                        Text("Bouncer", color = Color.White, style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
    }

    @Composable
    private fun LauncherIcon(shape: Shape, size: Dp) {
        Box(Modifier.size(size).clip(shape)) {
            Image(painterResource(R.drawable.ic_launcher_background), null, Modifier.fillMaxSize())
            // The 108 dp canvas is shown at 72/108: the launcher crops the outer edge.
            Image(painterResource(R.drawable.ic_launcher_foreground), null, Modifier.requiredSize(size * 1.5f))
        }
    }

    @Composable
    private fun ThemedIcon(size: Dp) {
        Box(Modifier.size(size).clip(CircleShape).background(Color(0xFFD9E3F7)), contentAlignment = Alignment.Center) {
            Image(
                painterResource(R.drawable.ic_launcher_monochrome), null,
                Modifier.requiredSize(size * 1.5f),
                colorFilter = ColorFilter.tint(Color(0xFF213555)),
            )
        }
    }

    private val sampleApps = listOf(
        AppItem(insta, "Instagram", null), AppItem("com.reddit.frontpage", "Reddit", null),
        AppItem(tiktok, "TikTok", null), AppItem(youtube, "YouTube", null),
        AppItem("com.android.chrome", "Chrome", null), AppItem("com.google.android.gm", "Gmail", null),
        AppItem("com.spotify.music", "Spotify", null), AppItem("com.whatsapp", "WhatsApp", null),
    )

    private val guests = setOf(insta, tiktok, youtube, "com.reddit.frontpage")

    private fun onboarding(page: Int, perms: PermissionStatus = PermissionStatus(), suffix: String = "", usage: UsageSummary? = null) = shot("onboarding_$page$suffix") {
        OnboardingFlow(
            page = page, onPage = {},
            persona = Persona.NANA, onPersona = {},
            apps = sampleApps, guestList = guests, onToggleApp = {},
            perms = perms, onGrant = {}, onFinish = {},
            animate = false,
            usage = usage,
            appLabel = { labels[it] ?: it },
        )
    }

    @Test fun onboarding_intro() = onboarding(0)
    @Test fun onboarding_scroll_tax() = onboarding(1)
    @Test fun onboarding_persona() = onboarding(2)
    @Test fun onboarding_guests() = onboarding(3)
    @Test fun onboarding_door() = onboarding(4, perms = PermissionStatus(usage = true))
    @Test fun onboarding_door_ready() = onboarding(4, PermissionStatus(usage = true, overlay = true, notifications = true), "_ready")
    @Test fun onboarding_your_time() = onboarding(5, PermissionStatus(usage = true, overlay = true), usage = UsageSummary.of(sessions, guests, zone))
    @Test fun onboarding_your_time_no_data() = onboarding(5, PermissionStatus(usage = true, overlay = true), "_no_data", UsageSummary.of(emptyList(), guests, zone))

    /** The back office, house rules open, with the bar at the bottom. */
    @Test fun back_office() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 3600))
        shot("back_office") {
            WithBar(Tab.OFFICE) {
                BackOfficeScreen(
                    state = counted,
                    perms = PermissionStatus(usage = true, overlay = true, notifications = false, battery = false),
                    version = "0.8.0",
                    duty = duty,
                    dutyDetail = duty.detail(localNow, clock),
                    appLabel = { labels[it] ?: it },
                    appIcon = { null },
                    onPersona = {}, onGrant = {}, onGuests = {}, onHours = {}, onBook = {}, onResearch = {},
                    rulesOpen = true,
                )
            }
        }
    }

    /** The research library with one study open. */
    @Test fun research() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 3000))
        shot("research") { ResearchScreen(onBack = {}, open = Study.PAUSE) }
    }

    /** Every study's picture at banner size, to check the drawings. */
    @Test fun research_art() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_6.copy(screenHeight = 2600))
        shot("research_art") {
            SpotlightBackdrop(curtains = false) {
                Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Study.entries.forEach { StudyArt(it, Modifier.fillMaxWidth().height(150.dp), corner = 16.dp) }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Study.entries.forEach { StudyArt(it, Modifier.size(64.dp), corner = 12.dp) }
                    }
                }
            }
        }
    }

    /** At risk (warning pill, no crack), the back of a VIP card, and a Legend catching the light. */
    @Test fun cards() = shot("cards") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                StatusCard(72, memberName = "BIG MO'S GUEST", animate = false)
                StatusCard(78, memberName = "BIG MO'S GUEST", animate = false, initiallyFlipped = true)
                StatusCard(96, memberName = "BIG MO'S GUEST", animate = false)
            }
        }
    }

    @Test fun card_backs() = shot("card_backs") {
        SpotlightBackdrop(curtains = false) {
            Column(Modifier.fillMaxSize().systemBarsPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                StatusCard(96, animate = false, initiallyFlipped = true)
                StatusCard(55, animate = false, initiallyFlipped = true)
                StatusCard(10, animate = false, initiallyFlipped = true)
            }
        }
    }

    @Test fun ceremony_promoted() = shot("ceremony_promoted") {
        TierCeremony(TierChange(Tier.REGULAR, Tier.VIP), Persona.BIG_MO, "Moving up. Card says VIP now. Don't lose it.", animate = false, onDone = {})
    }

    @Test fun ceremony_demoted() = shot("ceremony_demoted") {
        TierCeremony(TierChange(Tier.VIP, Tier.REGULAR), Persona.NANA, "Oh, love. Your card says Regular now. We'll fix it together.", animate = false, onDone = {})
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
                StatusCard(Tier.THIN_ICE.minScore + 5)
                StatusCard(Tier.VIP.minScore + 5)
            }
        }
    }
}
