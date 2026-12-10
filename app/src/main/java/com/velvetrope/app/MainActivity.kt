package com.velvetrope.app

import android.Manifest
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import com.velvetrope.app.ui.components.CurtainReveal
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.content.FileProvider
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.velvetrope.app.data.AppCatalog
import com.velvetrope.app.data.AppItem
import com.velvetrope.app.data.Duty
import com.velvetrope.app.data.clockFormatter
import com.velvetrope.app.guard.GuardService
import com.velvetrope.app.guard.Permissions
import com.velvetrope.app.ui.PermissionKind
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.book.ExcuseBookScreen
import com.velvetrope.app.ui.guests.GuestListScreen
import com.velvetrope.app.ui.hours.DoorHoursScreen
import com.velvetrope.app.ui.home.HomeScreen
import com.velvetrope.app.ui.home.LockdownUi
import com.velvetrope.app.ui.home.TodayStats
import com.velvetrope.app.ui.onboarding.OnboardingFlow
import com.velvetrope.app.ui.office.BackOfficeScreen
import com.velvetrope.app.ui.nav.Tab
import com.velvetrope.app.ui.nav.TabBar
import com.velvetrope.app.ui.research.ResearchScreen
import com.velvetrope.app.ui.research.Study
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.VelvetTheme
import com.velvetrope.app.ui.wrapped.WrappedScreen
import com.velvetrope.app.feel.Buzz
import com.velvetrope.app.feel.Feel
import com.velvetrope.app.feel.Speaker
import com.velvetrope.core.Cue
import com.velvetrope.core.DailyLimit
import com.velvetrope.core.DoorState
import com.velvetrope.core.EventType
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Lockdown
import com.velvetrope.core.TimeText
import com.velvetrope.core.LineBook
import com.velvetrope.core.SavedExcuse
import com.velvetrope.core.LineVars
import com.velvetrope.core.Moments
import com.velvetrope.core.Situation
import com.velvetrope.core.TierChange
import com.velvetrope.core.WeeklyWrap
import com.velvetrope.core.Baseline
import com.velvetrope.core.Insights
import com.velvetrope.core.Session
import com.velvetrope.core.TimeLedger
import com.velvetrope.core.UsageSummary
import com.velvetrope.core.WeeklyGoal
import com.velvetrope.app.ui.onboarding.ONBOARDING_PAGES
import com.velvetrope.app.ui.tab.TheTabScreen
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.time.Instant
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.util.Date
import java.util.Locale
import kotlin.random.Random

class MainActivity : ComponentActivity() {
    /** A tab asked for by whatever opened the app (the widget asks for The Tab). */
    private val askedTab = mutableStateOf<Tab?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val fresh = savedInstanceState == null
        if (fresh) askedTab.value = tabFrom(intent)
        setContent {
            VelvetTheme {
                Box(Modifier.fillMaxSize()) {
                    VelvetRoot(velvet, askedTab.value) { askedTab.value = null }
                    // Opening night: the curtains part once per launch, not on rotation.
                    var curtain by rememberSaveable { mutableStateOf(fresh) }
                    if (curtain) CurtainReveal { curtain = false }
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        askedTab.value = tabFrom(intent)
    }

    companion object {
        /** Name of a [Tab] to open on. */
        const val EXTRA_TAB = "com.velvetrope.app.extra.TAB"

        private fun tabFrom(intent: Intent?): Tab? =
            intent?.getStringExtra(EXTRA_TAB)?.let { name -> Tab.entries.firstOrNull { it.name == name } }
    }
}

private enum class Sub { GUESTS, HOURS, BOOK, RESEARCH }

private const val WEEK_MILLIS = 7L * 24 * 60 * 60 * 1000
private const val HOUR_MILLIS = 60L * 60 * 1000

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun VelvetRoot(app: VelvetApp, askedTab: Tab?, onAsked: () -> Unit) {
    val context = LocalContext.current
    val view = LocalView.current
    val repo = app.door
    val state by repo.state.collectAsStateWithLifecycle()
    var perms by remember { mutableStateOf(PermissionStatus.check(context)) }
    var apps by remember { mutableStateOf<List<AppItem>>(emptyList()) }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }

    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        perms = PermissionStatus.check(context)
        now = System.currentTimeMillis()
        if (repo.value.onboarded) GuardService.start(context)
    }
    // Keep "on duty until …" fresh while the app is open.
    LaunchedEffect(Unit) {
        while (true) {
            delay(30_000)
            now = System.currentTimeMillis()
        }
    }
    LaunchedEffect(Unit) {
        apps = withContext(Dispatchers.IO) { app.catalog.launchable() }
        if (!repo.value.onboarded && repo.value.guestList.isEmpty()) {
            val suggested = apps.map { it.pkg }.filter { it in AppCatalog.SUGGESTED }.toSet()
            repo.edit { it.copy(guestList = suggested) }
        }
    }

    val askNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        perms = PermissionStatus.check(context)
    }
    val grant: (PermissionKind) -> Unit = { kind ->
        when (kind) {
            PermissionKind.USAGE -> Permissions.open(context, Permissions.usageAccessIntent(context))
            PermissionKind.OVERLAY -> Permissions.open(context, Permissions.overlayIntent(context))
            PermissionKind.BATTERY -> Permissions.open(context, Permissions.batteryIntent(context))
            PermissionKind.NOTIFICATIONS ->
                if (Build.VERSION.SDK_INT >= 33 && !perms.notifications) {
                    askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    Permissions.open(context, Permissions.notificationSettingsIntent(context))
                }
        }
    }
    val zone = remember { ZoneId.systemDefault() }
    val reader = app.usage
    // How long a usual visit to each guarded app lasted before the Bouncer: measured once per app.
    LaunchedEffect(state.guestList, perms.usage) {
        if (!perms.usage) return@LaunchedEffect
        val missing = repo.value.guestList - repo.value.visitBaseline.keys
        if (missing.isEmpty()) return@LaunchedEffect
        val to = System.currentTimeMillis()
        val week = withContext(Dispatchers.IO) { reader.sessions(to - WEEK_MILLIS, to) }
        repo.edit { s ->
            s.copy(
                visitBaseline = s.visitBaseline + missing.filter { it !in s.visitBaseline }.associateWith { Baseline.typicalMinutes(week, it) },
                ledgerSince = s.ledgerSince ?: to,
            )
        }
    }
    // Screen time since the start of the week (and at least the last 7 days), read off the main thread.
    val sessions by produceState<List<Session>?>(null, perms.usage, now, state.onboarded) {
        if (!state.onboarded) return@produceState
        val to = System.currentTimeMillis()
        val from = minOf(TimeLedger.weekStart(to, zone), to - WEEK_MILLIS) - HOUR_MILLIS
        value = withContext(Dispatchers.IO) { if (perms.usage) reader.sessions(from, to) else emptyList() }
    }

    val toggleApp: (String) -> Unit = { pkg ->
        repo.edit { s -> s.copy(guestList = if (pkg in s.guestList) s.guestList - pkg else s.guestList + pkg) }
    }

    if (!state.onboarded) {
        var page by rememberSaveable { mutableIntStateOf(0) }
        val summary by produceState<UsageSummary?>(null, page == ONBOARDING_PAGES - 1, perms.usage, state.guestList) {
            if (page != ONBOARDING_PAGES - 1 || !perms.usage) return@produceState
            val to = System.currentTimeMillis()
            val guests = state.guestList
            value = withContext(Dispatchers.IO) { UsageSummary.of(reader.sessions(to - WEEK_MILLIS, to), guests, zone) }
        }
        BackHandler(enabled = page > 0) { page-- }
        OnboardingFlow(
            page = page,
            onPage = { page = it },
            persona = state.persona,
            onPersona = { p -> repo.edit { it.copy(persona = p) } },
            apps = apps,
            guestList = state.guestList,
            onToggleApp = toggleApp,
            perms = perms,
            onGrant = grant,
            onFinish = {
                repo.edit { it.copy(onboarded = true, ledgerSince = it.ledgerSince ?: System.currentTimeMillis()) }
                GuardService.start(context)
            },
            usage = summary,
            appLabel = app.catalog::label,
            appIcon = app.catalog::icon,
        )
        return
    }

    var tab by rememberSaveable { mutableStateOf(Tab.DOOR) }
    // Guest list, door hours, the Excuse Book and the research open over the tabs; back returns to the tab.
    var sub by rememberSaveable { mutableStateOf<Sub?>(null) }
    var study by rememberSaveable { mutableStateOf<Study?>(null) }
    LaunchedEffect(askedTab) {
        if (askedTab != null) {
            tab = askedTab
            sub = null
            onAsked()
        }
    }
    val closeSub: () -> Unit = { sub = null }
    val openResearch: (Study?) -> Unit = { s ->
        study = s
        sub = Sub.RESEARCH
    }
    val selectTab: (Tab) -> Unit = { t ->
        tab = t
        if (t == Tab.TAB || t == Tab.WRAPPED) now = System.currentTimeMillis()
        Feel(view, sounds = false, haptics = state.haptics).buzz(Buzz.TICK)
    }
    BackHandler(enabled = sub != null) { closeSub() }
    BackHandler(enabled = sub == null && tab != Tab.DOOR) { tab = Tab.DOOR }
    val timeFormat = remember { DateFormat.getTimeFormat(context) }
    val clock = remember { context.clockFormatter() }
    val catalog = app.catalog
    val scope = rememberCoroutineScope()
    val localNow = remember(now) { LocalDateTime.ofInstant(Instant.ofEpochMilli(now), ZoneId.systemDefault()) }
    val duty = remember(state.schedule, localNow) { Duty.of(state.schedule, localNow) }
    val dutyDetail = remember(duty, localNow) { duty.detail(localNow, clock) }
    val ledger = remember(state, sessions, now) { sessions?.let { TimeLedger.compute(state, it, now, zone) } }
    val lockdown = remember(state.lockdownUntil, state.events, now) { lockdownUi(state, System.currentTimeMillis(), zone, clock) }

    AnimatedContent(
        targetState = sub,
        transitionSpec = { fadeIn(tween(260)) togetherWith fadeOut(tween(200)) },
        label = "sub",
    ) { current ->
        when (current) {
            Sub.GUESTS -> GuestListScreen(
                apps = apps,
                guestList = state.guestList,
                onToggle = toggleApp,
                onBack = closeSub,
                limits = state.dailyLimits,
                usedToday = remember(state, now) { state.guestList.associateWith { DailyLimit.usedToday(state, it, repo.engine, now) } },
                onLimit = { pkg, minutes ->
                    repo.edit { s -> s.copy(dailyLimits = if (minutes == null) s.dailyLimits - pkg else s.dailyLimits + (pkg to minutes)) }
                },
            )
            Sub.HOURS -> DoorHoursScreen(
                schedule = state.schedule,
                persona = state.persona,
                now = localNow,
                is24h = remember { DateFormat.is24HourFormat(context) },
                clock = clock,
                onChange = { schedule -> repo.edit { it.copy(schedule = schedule) } },
                onBack = closeSub,
            )
            Sub.BOOK -> ExcuseBookScreen(
                book = state.excuseBook,
                persona = state.persona,
                now = now,
                onForget = { saved -> repo.edit { it.copy(excuseBook = ExcuseBook.forget(it.excuseBook, saved.key)) } },
                onRestore = { saved -> repo.edit { it.copy(excuseBook = ExcuseBook.restore(it.excuseBook, saved).book) } },
                onWrite = { text ->
                    var torn: SavedExcuse? = null
                    repo.edit {
                        val entry = ExcuseBook.write(it.excuseBook, text, System.currentTimeMillis())
                        torn = entry.evicted
                        it.copy(excuseBook = entry.book)
                    }
                    torn?.let { Toast.makeText(context, "Tore out “${it.label}” to make room.", Toast.LENGTH_SHORT).show() }
                },
                onBack = closeSub,
            )
            Sub.RESEARCH -> ResearchScreen(onBack = closeSub, open = study)
            null -> Column(Modifier.fillMaxSize().background(Velvet.Night)) {
                // The bar below takes the navigation bar's room, so the tabs don't pad for it again.
                Box(Modifier.weight(1f).fillMaxWidth().consumeWindowInsets(WindowInsets.navigationBars)) {
                    AnimatedContent(
                        targetState = tab,
                        transitionSpec = { fadeIn(tween(220)) togetherWith fadeOut(tween(160)) },
                        label = "tab",
                    ) { shown ->
                        when (shown) {
                            Tab.DOOR -> {
                                val homeMoment = Moments.home(state)
                                val greeting = remember(state.persona, state.tier, homeMoment) {
                                    LineBook.pick(state.persona, homeMoment, LineVars(tier = state.tier.label), Random.Default).text
                                }
                                val ceremony = TierChange.pending(state)
                                val ceremonyLine = remember(ceremony, state.persona) {
                                    ceremony?.let {
                                        val moment = if (it.promoted) Situation.PROMOTED else Situation.DEMOTED
                                        LineBook.pick(state.persona, moment, LineVars(tier = it.to.label), Random.Default).text
                                    }.orEmpty()
                                }
                                val goalParty = ledger != null && WeeklyGoal.shouldCelebrate(state, ledger, now, zone)
                                val goalLine = remember(goalParty, state.persona) {
                                    if (!goalParty) "" else LineBook.pick(state.persona, Situation.GOAL_REACHED, LineVars(count = (state.weeklyGoalMinutes ?: 0) / 60), Random.Default).text
                                }
                                val endParty: () -> Unit = { repo.edit { it.copy(goalCelebratedWeek = TimeLedger.weekKey(System.currentTimeMillis(), zone)) } }
                                HomeScreen(
                                    state = state,
                                    perms = perms,
                                    greeting = greeting,
                                    today = remember(state, now) { TodayStats.of(repo.engine, state, now) },
                                    appLabel = catalog::label,
                                    formatTime = { timeFormat.format(Date(it)) },
                                    onFix = grant,
                                    ceremony = ceremony,
                                    ceremonyLine = ceremonyLine,
                                    onCeremonyDone = { repo.edit { it.copy(cardTier = it.tier) } },
                                    ledger = ledger,
                                    goalParty = goalParty,
                                    goalLine = goalLine,
                                    onGoalPartyDone = endParty,
                                    lockdown = lockdown,
                                    onLockdown = { hours ->
                                        repo.edit { repo.engine.startLockdown(it, hours, System.currentTimeMillis()) }
                                        now = System.currentTimeMillis()
                                    },
                                    onEndLockdown = {
                                        repo.edit { repo.engine.endLockdownEarly(it, System.currentTimeMillis()) }
                                        now = System.currentTimeMillis()
                                    },
                                )
                                BackHandler(enabled = ceremony != null) { repo.edit { it.copy(cardTier = it.tier) } }
                                BackHandler(enabled = ceremony == null && goalParty) { endParty() }
                            }
                            Tab.TAB -> TheTabScreen(
                                ledger = ledger,
                                persona = state.persona,
                                weekLabel = remember(now) { "Week of " + SimpleDateFormat("MMM d", Locale.US).format(Date(TimeLedger.weekStart(now, zone))) },
                                appLabel = catalog::label,
                                appIcon = catalog::icon,
                                onGoal = { minutes -> repo.edit { it.copy(weeklyGoalMinutes = minutes) } },
                                onResearch = { openResearch(Study.GUESSES) },
                            )
                            Tab.WRAPPED -> {
                                val wrap = remember(state, now) { WeeklyWrap.compute(state, now, state.persona) }
                                val range = remember(wrap) {
                                    val f = SimpleDateFormat("MMM d", Locale.US)
                                    f.format(Date(wrap.from)) + " – " + f.format(Date(wrap.to))
                                }
                                WrappedScreen(
                                    wrap = wrap,
                                    persona = state.persona,
                                    dateRange = range,
                                    appLabel = catalog::label,
                                    appIcon = catalog::icon,
                                    onShare = { image -> scope.launch { shareStory(context, image) } },
                                    timeBack = remember(state, sessions, wrap) { TimeLedger.savedBetween(state, sessions.orEmpty(), wrap.from, wrap.to) },
                                    insights = remember(state.events, now) { Insights.of(state.events, zone, now) },
                                    formatHour = { h -> clock(LocalTime.of(h, 0)) },
                                    youPerDay = remember(ledger) { ledger?.let(::usedPerDay) },
                                    onResearch = { openResearch(Study.WORLD) },
                                )
                            }
                            Tab.OFFICE -> BackOfficeScreen(
                                state = state,
                                perms = perms,
                                version = BuildConfig.VERSION_NAME,
                                duty = duty,
                                dutyDetail = dutyDetail,
                                appLabel = catalog::label,
                                appIcon = catalog::icon,
                                onPersona = { p -> repo.edit { it.copy(persona = p) } },
                                onGrant = grant,
                                onGuests = { sub = Sub.GUESTS },
                                onHours = { sub = Sub.HOURS },
                                onBook = { sub = Sub.BOOK },
                                onResearch = { openResearch(null) },
                                onSounds = { on ->
                                    repo.edit { it.copy(sounds = on) }
                                    if (on) Speaker.play(context, Cue.WALK_AWAY)
                                },
                                onHaptics = { on ->
                                    repo.edit { it.copy(haptics = on) }
                                    if (on) Feel(view, sounds = false, haptics = true).buzz(Buzz.GOOD)
                                },
                            )
                        }
                    }
                }
                TabBar(tab, selectTab)
            }
        }
    }
}

/** Average daily time in guarded apps so far this week, or null before any use. */
private fun usedPerDay(ledger: TimeLedger): Long? {
    if (ledger.usedWeek <= 0) return null
    val days = ledger.week.count { !it.date.isAfter(ledger.today) }.coerceAtLeast(1)
    return ledger.usedWeek / days
}

/**
 * The poster at story size (1080×1920), on the night background so the rounded corners don't show.
 * On Android 9+ the screen snapshot is a HARDWARE bitmap, which a normal Canvas can't draw, so it is
 * copied into ordinary memory first.
 */
private fun story(image: ImageBitmap): Bitmap {
    val out = Bitmap.createBitmap(STORY_W, STORY_H, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    canvas.drawColor(0xFF0B0710.toInt())
    val src = image.asAndroidBitmap().let { if (it.config == Bitmap.Config.HARDWARE) it.copy(Bitmap.Config.ARGB_8888, false) else it }
    val scale = minOf(STORY_W.toFloat() / src.width, STORY_H.toFloat() / src.height)
    val w = src.width * scale
    val h = src.height * scale
    val left = (STORY_W - w) / 2f
    val top = (STORY_H - h) / 2f
    canvas.drawBitmap(src, null, RectF(left, top, left + w, top + h), Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
    return out
}

private const val STORY_W = 1080
private const val STORY_H = 1920

/** Saves the poster as a story-sized PNG and opens the share sheet. [image] is null if the snapshot failed. */
private suspend fun shareStory(context: Context, image: ImageBitmap?) {
    runCatching {
        checkNotNull(image) { "No snapshot" }
        val file = withContext(Dispatchers.Default) {
            val dir = File(context.cacheDir, "shared").apply { mkdirs() }
            File(dir, "excuse-wrapped.png").also { f -> f.outputStream().use { story(image).compress(Bitmap.CompressFormat.PNG, 100, it) } }
        }
        val uri = FileProvider.getUriForFile(context, context.packageName + ".files", file)
        val send = Intent(Intent.ACTION_SEND)
            .setType("image/png")
            .putExtra(Intent.EXTRA_STREAM, uri)
            .putExtra(Intent.EXTRA_TEXT, "My week at the door, according to my bouncer. #ExcuseWrapped")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        send.clipData = ClipData.newRawUri("Excuse Wrapped", uri)
        context.startActivity(Intent.createChooser(send, "Share your Excuse Wrapped"))
    }.onFailure {
        Toast.makeText(context, "Couldn't share the poster. Please try again.", Toast.LENGTH_SHORT).show()
    }
}

/** What the Home card shows while a lockdown runs, or null when there is none. */
private fun lockdownUi(state: DoorState, now: Long, zone: ZoneId, clock: (LocalTime) -> String): LockdownUi? {
    val until = state.lockdownUntil ?: return null
    if (!Lockdown.isOn(state, now)) return null
    val left = Lockdown.millisLeft(state, now)
    val total = state.events.lastOrNull { it.type == EventType.LOCKDOWN }?.minutes?.let { it * 60_000L }?.takeIf { it >= left } ?: left
    return LockdownUi(
        left = TimeText.short(left.coerceAtLeast(60_000L)),
        ends = clock(Instant.ofEpochMilli(until).atZone(zone).toLocalTime()),
        progress = if (total <= 0) 0f else (left.toFloat() / total).coerceIn(0f, 1f),
    )
}
