package com.velvetrope.app.gate

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import com.velvetrope.app.data.DoorRepository
import com.velvetrope.app.ui.gate.ExcuseChoice
import com.velvetrope.app.ui.gate.GateActions
import com.velvetrope.app.ui.gate.GateStep
import com.velvetrope.app.ui.gate.GateUi
import com.velvetrope.app.ui.research.Study
import com.velvetrope.core.DailyLimit
import com.velvetrope.core.DoorEngine
import com.velvetrope.core.DoorState
import com.velvetrope.core.EventType
import com.velvetrope.core.Excuse
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Excuses
import com.velvetrope.core.FactMoment
import com.velvetrope.core.LineBook
import com.velvetrope.core.LineVars
import com.velvetrope.core.Lockdown
import com.velvetrope.core.Moments
import com.velvetrope.core.Negotiator
import com.velvetrope.core.ResearchMoments
import com.velvetrope.core.SavedExcuse
import com.velvetrope.core.Situation
import com.velvetrope.core.StickyDoor
import com.velvetrope.core.TimeText
import com.velvetrope.core.TrustEvent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.random.Random

/** Runs one visit to the door: excuse, minutes, negotiation, the wait, and the verdict. */
class GateModel(
    private val repo: DoorRepository,
    private val app: String,
    private val appLabel: String,
    appIcon: ImageBitmap?,
    timesUp: Boolean,
    private val scope: CoroutineScope,
    private val nav: Nav,
    private val formatTime: (Long) -> String,
    private val random: Random = Random.Default,
    private val clock: () -> Long = System::currentTimeMillis,
) : GateActions {

    interface Nav {
        fun openApp(app: String)
        fun goHome()
    }

    private val engine: DoorEngine get() = repo.engine
    private val lastLine = mutableMapOf<Situation, Int>()
    private var job: Job? = null
    private var granted = 0
    private var pushed = false

    var ui by mutableStateOf(start(appIcon, timesUp))
        private set

    init {
        if (ui.step == GateStep.TIMES_UP) startGraceClock()
    }

    private fun say(situation: Situation, vars: LineVars = LineVars()): String {
        val state = repo.value
        val picked = LineBook.pick(
            state.persona, situation,
            vars.copy(app = appLabel, tier = state.tier.label),
            random, lastLine[situation],
        )
        lastLine[situation] = picked.index
        return picked.text
    }

    private fun start(appIcon: ImageBitmap?, timesUp: Boolean): GateUi {
        val state = repo.value
        val now = clock()
        val limitLeft = DailyLimit.left(state, app, engine, now)
        val base = GateUi(
            persona = state.persona,
            appLabel = appLabel,
            appIcon = appIcon,
            tier = state.tier,
            excuses = excuseChoices(state, now),
            entriesToday = engine.entriesToday(state, now),
            walkAwaysToday = engine.walkAwaysToday(state, now),
            walkAwayReward = engine.walkAwayReward(state, now),
            busyVisit = engine.nextVisitIsBusy(state, now),
            dailyLimit = state.dailyLimits[app],
            limitLeft = limitLeft,
            sounds = state.sounds,
            haptics = state.haptics,
        )
        val pass = state.passes[app]
        if (timesUp && pass != null && pass.timesUpShown) {
            return base.copy(
                step = GateStep.TIMES_UP,
                line = say(Situation.TIMES_UP, LineVars(minutes = pass.minutes)),
                promisedMinutes = pass.minutes,
                promisedExcuse = excuseLabel(state, pass.excuseKey),
                canExtend = !pass.extended,
                graceLeft = graceLeft(pass.expiresAt, now),
            )
        }
        val lockedUntil = state.lockdownUntil
        if (lockedUntil != null && Lockdown.isOn(state, now)) {
            return base.copy(
                step = GateStep.LOCKED,
                line = say(Situation.LOCKED_DOWN),
                lockdownEnds = formatTime(lockedUntil),
                lockdownLeft = TimeText.short(Lockdown.millisLeft(state, now).coerceAtLeast(DoorEngine.MINUTE)),
            )
        }
        if (limitLeft == 0) {
            return base.copy(step = GateStep.OVER_LIMIT, line = say(Situation.OVER_LIMIT, LineVars(minutes = state.dailyLimits[app] ?: 0)))
        }
        val greeting = Moments.greeting(state, now, engine.zone)
        return base.copy(step = GateStep.EXCUSE, line = say(greeting), prompt = say(Situation.ASK_EXCUSE))
    }

    /** The house excuses, then the user's own from the Excuse Book (most recently used first). */
    private fun excuseChoices(state: DoorState, now: Long): List<ExcuseChoice> {
        val house = Excuses.presets.map { ExcuseChoice(it, engine.excuseCountToday(state, it.key, now)) }
        val own = ExcuseBook.ordered(state.excuseBook).map { ExcuseChoice(it.excuse, engine.excuseCountToday(state, it.key, now), saved = true) }
        return house + own
    }

    private fun excuseLabel(state: DoorState, key: String): String? =
        Excuses.presets.firstOrNull { it.key == key }?.label
            ?: state.excuseBook.firstOrNull { it.key == key }?.label
            ?: state.events.lastOrNull { it.excuseKey == key && it.excuseLabel != null }?.excuseLabel

    private fun graceLeft(expiresAt: Long, now: Long): Int =
        ((expiresAt + GRACE_MILLIS - now + 999) / 1000).toInt().coerceIn(0, (GRACE_MILLIS / 1000).toInt())

    // ---- Actions ----

    override fun pickExcuse(excuse: Excuse) {
        if (ui.step != GateStep.EXCUSE || excuse.label.isBlank()) return
        val now = clock()
        val count = engine.excuseCountToday(repo.value, excuse.key, now) + 1
        val situation = if (count > 1) Situation.EXCUSE_REPEAT else Situation.EXCUSE_FIRST
        // The user's own words go in the Excuse Book; a full book loses the one used longest ago.
        var torn: SavedExcuse? = null
        if (ExcuseBook.isCustom(excuse.key)) {
            repo.edit { state ->
                val entry = ExcuseBook.use(state.excuseBook, excuse, now)
                torn = entry.evicted
                state.copy(excuseBook = entry.book)
            }
        }
        ui = ui.copy(
            step = GateStep.MINUTES,
            excuse = excuse,
            line = say(situation, LineVars(excuse = excuse.label, count = count)),
            prompt = say(Situation.ASK_MINUTES),
            bookNote = torn?.let { "${repo.value.persona.displayName} tore out “${it.label}” to make room." },
        )
    }

    override fun pickMinutes(minutes: Int) {
        if (ui.step != GateStep.MINUTES) return
        val left = DailyLimit.left(repo.value, app, engine, clock())
        val offer = DailyLimit.offer(Negotiator.counterOffer(minutes, repo.value.tier, ui.entriesToday), left)
        ui = ui.copy(requested = minutes, offer = offer, pushFor = DailyLimit.pushGrant(minutes, left), limitLeft = left)
        if (offer >= minutes) {
            beginWait(minutes, pushed = false, opening = say(Situation.OFFER_SAME, LineVars(minutes = minutes)))
        } else {
            ui = ui.copy(step = GateStep.OFFER, line = say(Situation.COUNTER_OFFER, LineVars(minutes = minutes, offer = offer)))
        }
    }

    override fun acceptOffer() {
        if (ui.step == GateStep.OFFER) beginWait(ui.offer, pushed = false, opening = null)
    }

    override fun push() {
        if (ui.step == GateStep.OFFER) {
            beginWait(ui.pushFor, pushed = true, opening = say(Situation.PUSHED, LineVars(minutes = ui.pushFor)))
        }
    }

    /** Over the daily limit: a few minutes more, for a price. */
    override fun pushPastLimit() {
        if (ui.step != GateStep.OVER_LIMIT) return
        val minutes = DailyLimit.PUSH_PAST
        ui = ui.copy(excuse = Excuses.PAST_LIMIT, requested = minutes)
        beginWait(minutes, pushed = true, opening = say(Situation.PUSHED, LineVars(minutes = minutes)))
    }

    private fun beginWait(minutes: Int, pushed: Boolean, opening: String?) {
        granted = minutes
        this.pushed = pushed
        val wait = StickyDoor.waitSeconds(ui.entriesToday, repo.value.tier, pushed)
        if (wait <= 0) {
            if (opening != null) ui = ui.copy(line = opening)
            admit()
            return
        }
        ui = ui.copy(
            step = GateStep.WAITING,
            waitTotal = wait,
            waitLeft = wait,
            line = opening ?: say(Situation.WAITING),
            fact = factFor(FactMoment.GATE_WAIT, Study.CHECKING),
        )
        job?.cancel()
        job = scope.launch {
            var left = wait
            while (left > 0) {
                delay(1000)
                left--
                ui = ui.copy(waitLeft = left)
                if (wait >= 10 && left == wait / 2) ui = ui.copy(line = say(Situation.WAITING))
            }
            admit()
        }
    }

    /** [study] if [moment] hasn't shown a finding yet today (and marks it shown), else null. */
    private fun factFor(moment: FactMoment, study: Study): Study? {
        val now = clock()
        if (!ResearchMoments.due(repo.value, moment, now, engine.zone)) return null
        repo.edit { ResearchMoments.seen(it, moment, now, engine.zone) }
        return study
    }

    private fun admit() {
        val now = clock()
        val excuse = ui.excuse ?: Excuses.CHECKING
        val after = repo.edit { engine.enter(it, app, excuse, ui.requested.coerceAtLeast(granted), granted, pushed, now) }
        val serial = after.events.count { it.type == EventType.ENTERED }
        ui = ui.copy(
            step = GateStep.ADMITTED,
            ticketMinutes = granted,
            validUntil = formatTime(now + granted * DoorEngine.MINUTE),
            serial = "%04d".format(serial),
            line = say(Situation.ADMIT, LineVars(minutes = granted)),
        )
        job = scope.launch {
            delay(ADMIT_PAUSE)
            nav.openApp(app)
        }
    }

    override fun walkAway() {
        if (ui.step !in WALKABLE) return
        job?.cancel()
        val now = clock()
        val before = repo.value.trust
        val after = repo.edit { engine.walkAway(it, app, ui.excuse, now) }
        val walkAways = engine.walkAwaysToday(after, now)
        ui = ui.copy(
            step = GateStep.WALKED_AWAY,
            fact = factFor(FactMoment.GATE_WALK, Study.PAUSE),
            line = say(Moments.walkAway(walkAways), LineVars(count = walkAways)),
            trustDelta = after.trust - before,
            walkAwaysToday = walkAways,
            tier = after.tier,
        )
    }

    override fun leaveNow() {
        if (ui.step != GateStep.TIMES_UP) return
        job?.cancel()
        val now = clock()
        val before = repo.value
        val pass = before.passes[app]
        val after = repo.edit { engine.leaveAfterTimesUp(it, app, now) }
        val kept = pass != null && after.events.lastOrNull()?.let { it.at == now && it.type == EventType.LEFT_IN_GRACE } == true
        ui = ui.copy(
            step = GateStep.LEFT,
            keptWord = kept,
            trustDelta = if (pass == null) TrustEvent.PROMISE_BROKEN.delta else after.trust - before.trust,
            line = say(if (kept) Situation.LEFT_ON_TIME else Situation.PROMISE_BROKEN, LineVars(minutes = ui.promisedMinutes)),
            tier = after.tier,
        )
    }

    override fun extend() {
        if (ui.step != GateStep.TIMES_UP || !ui.canExtend) return
        job?.cancel()
        val now = clock()
        repo.edit { engine.extend(it, app, now) }
        ui = ui.copy(
            step = GateStep.ADMITTED,
            ticketMinutes = 2,
            validUntil = formatTime(now + 2 * DoorEngine.MINUTE),
            serial = "EXTRA",
            line = say(Situation.EXTENDED),
        )
        job = scope.launch {
            delay(ADMIT_PAUSE)
            nav.openApp(app)
        }
    }

    override fun done() = nav.goHome()

    /** System back: the polite way out of whatever is on screen. */
    fun back() {
        when (ui.step) {
            in WALKABLE -> walkAway()
            GateStep.TIMES_UP -> leaveNow()
            GateStep.WALKED_AWAY, GateStep.LEFT -> done()
            GateStep.ADMITTED -> Unit
            else -> Unit
        }
    }

    fun dispose() {
        job?.cancel()
    }

    private fun startGraceClock() {
        val pass = repo.value.passes[app] ?: return
        job = scope.launch {
            while (ui.step == GateStep.TIMES_UP) {
                val left = graceLeft(pass.expiresAt, clock())
                ui = ui.copy(graceLeft = left)
                if (left == 0) break
                delay(500)
            }
        }
    }

    private companion object {
        const val GRACE_MILLIS = 60_000L
        const val ADMIT_PAUSE = 2_300L
        val WALKABLE = setOf(GateStep.EXCUSE, GateStep.MINUTES, GateStep.OFFER, GateStep.WAITING, GateStep.OVER_LIMIT, GateStep.LOCKED)
    }
}
