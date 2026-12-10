package com.velvetrope.app.guard

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.velvetrope.app.data.DoorRepository
import com.velvetrope.app.gate.GateActivity
import com.velvetrope.app.velvet
import com.velvetrope.core.DoorState
import com.velvetrope.core.ExpiryOutcome
import com.velvetrope.core.Lockdown
import com.velvetrope.core.Situation
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.time.LocalDateTime

/**
 * The bouncer's shift. Watches which app is on screen (about once a second, only while the screen
 * is on), sends people to the door, and keeps track of passes running out.
 */
class GuardService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var loop: Job? = null
    private lateinit var repo: DoorRepository
    private lateinit var detector: ForegroundDetector
    private var lastGateAt = 0L
    private var lastGateApp: String? = null

    /** Whether the bouncer was on duty at the last tick (null before the first one). */
    private var wasOnDuty: Boolean? = null

    /** Whether a lockdown was on at the last tick, so the notification can catch up when it lifts. */
    private var wasLocked: Boolean? = null

    /** When we last said the door can't be staffed, so the nudge doesn't repeat every second. */
    private var lastUnstaffedAt = 0L

    /** When the screen last went dark. Passes that run out while it's dark were kept, not broken. */
    @Volatile
    private var screenOffAt = 0L

    private val screen = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            when (intent.action) {
                Intent.ACTION_SCREEN_OFF -> {
                    stopLoop()
                    val now = System.currentTimeMillis()
                    screenOffAt = now
                    scope.launch { runCatching { leftBySleeping(now) } }
                }
                Intent.ACTION_SCREEN_ON, Intent.ACTION_USER_PRESENT -> startLoop()
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        repo = velvet.door
        detector = ForegroundDetector(this)
        goForeground(repo.value)
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_OFF)
            addAction(Intent.ACTION_SCREEN_ON)
            addAction(Intent.ACTION_USER_PRESENT)
        }
        ContextCompat.registerReceiver(this, screen, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
        // Keep the ongoing notification in step with the persona, mode and tier.
        scope.launch {
            repo.state
                .distinctUntilChangedBy { Triple(it.persona, it.tier, it.guestList.size) to (it.schedule to it.lockdownUntil) }
                .collect { goForeground(it) }
        }
        // Keep the home-screen widget in step with the door.
        scope.launch {
            repo.state
                .distinctUntilChangedBy { listOf(it.trust, it.events.size, it.lockdownUntil, it.weeklyGoalMinutes, it.schedule) }
                .collect { runCatching { BouncerWidget.refresh(this@GuardService) } }
        }
        if (getSystemService(PowerManager::class.java)?.isInteractive != false) startLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        goForeground(repo.value)
        if (!repo.value.onboarded) {
            stopSelf()
            return START_NOT_STICKY
        }
        return START_STICKY
    }

    override fun onDestroy() {
        runCatching { unregisterReceiver(screen) }
        scope.cancel()
        super.onDestroy()
    }

    private fun goForeground(state: DoorState) {
        runCatching {
            ServiceCompat.startForeground(
                this, Notifier.GUARD_ID, Notifier.guard(this, state),
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
            )
        }
    }

    private fun startLoop() {
        if (loop?.isActive == true) return
        loop = scope.launch {
            runCatching { settleAfterSleep(System.currentTimeMillis()) }
            while (isActive) {
                runCatching { tick(System.currentTimeMillis()) }
                delay(TICK_MILLIS)
            }
        }
    }

    private fun stopLoop() {
        loop?.cancel()
        loop = null
    }

    private fun tick(now: Long) {
        val state = repo.value
        if (!state.onboarded) return
        val onDuty = state.schedule.isOnDuty(LocalDateTime.now())
        val locked = Lockdown.isOn(state, now)
        if ((wasOnDuty != null && wasOnDuty != onDuty) || (wasLocked != null && wasLocked != locked)) {
            goForeground(state)
            runCatching { BouncerWidget.refresh(this) }
        }
        wasOnDuty = onDuty
        wasLocked = locked
        if (!Permissions.hasUsageAccess(this)) return
        val fg = detector.poll(now) ?: return
        val engine = repo.engine

        // 1. Passes that ran out, and people who stayed after "time's up".
        for ((app, pass) in state.passes) {
            // Old back-door windows (from the retired bank-safe door) just close quietly.
            val inside = fg == app && !pass.backDoor
            if (pass.timesUpShown) {
                if (!inside && fg != packageName) {
                    repo.edit { engine.leaveAfterTimesUp(it, app, now) }
                    Notifier.clear(this, app)
                } else if (inside) {
                    val before = repo.value
                    val broken = engine.checkBroken(before, app, now)
                    if (broken != null) {
                        repo.edit { engine.checkBroken(it, app, now) ?: it }
                        Notifier.alert(this, repo.value, app, velvet.catalog.label(app), Situation.PROMISE_BROKEN)
                    }
                }
            } else if (now >= pass.expiresAt) {
                var outcome: ExpiryOutcome? = null
                repo.edit { current ->
                    engine.onExpiry(current, app, stillInside = inside, now = now).also { outcome = it }.state
                }
                when (outcome?.kind) {
                    ExpiryOutcome.Kind.TIMES_UP -> timesUp(app, pass.minutes)
                    ExpiryOutcome.Kind.BACK_DOOR_AGAIN ->
                        Notifier.alert(this, repo.value, app, velvet.catalog.label(app), Situation.BACK_DOOR_AGAIN)
                    else -> Unit
                }
            }
        }

        // 2. Someone walked up to a guarded app without a ticket. Off duty, the rope is down,
        // unless the user locked everything down.
        val latest = repo.value
        if (!onDuty && !Lockdown.isOn(latest, now)) return
        if (fg in latest.guestList && !engine.hasValidPass(latest, fg, now) && latest.passes[fg]?.timesUpShown != true) {
            if (canShowGate()) {
                showGate(fg, timesUp = false, now = now)
            } else if (now - lastUnstaffedAt > UNSTAFFED_NOTICE_EVERY) {
                // Without "Display over other apps" the bouncer can't step in: no penalty, just a nudge.
                lastUnstaffedAt = now
                Notifier.unstaffed(this, repo.value)
            }
        }
    }

    /** Locking the phone after "time's up" counts as walking out. */
    private fun leftBySleeping(now: Long) {
        val engine = repo.engine
        for ((app, pass) in repo.value.passes) {
            if (pass.timesUpShown) {
                repo.edit { engine.leaveAfterTimesUp(it, app, now) }
                Notifier.clear(this, app)
            }
        }
    }

    /** Passes that ran out while the screen was off: nobody was inside, so the promise was kept. */
    private fun settleAfterSleep(now: Long) {
        val engine = repo.engine
        for ((app, pass) in repo.value.passes) {
            if (!pass.timesUpShown && now >= pass.expiresAt && pass.expiresAt >= screenOffAt) {
                repo.edit { engine.onExpiry(it, app, stillInside = false, now = now).state }
            }
        }
    }

    private fun timesUp(app: String, minutes: Int) {
        val state = repo.value
        if (canShowGate()) {
            showGate(app, timesUp = true, now = System.currentTimeMillis(), force = true)
        } else {
            Notifier.alert(this, state, app, velvet.catalog.label(app), Situation.TIMES_UP, minutes)
        }
    }

    private fun canShowGate() = Permissions.canOverlay(this)

    private fun showGate(app: String, timesUp: Boolean, now: Long, force: Boolean = false) {
        if (!force && GateActivity.showing) return
        if (!force && app == lastGateApp && now - lastGateAt < GATE_THROTTLE) return
        lastGateApp = app
        lastGateAt = now
        runCatching { startActivity(GateActivity.gateIntent(this, app, timesUp)) }
    }

    companion object {
        private const val TICK_MILLIS = 700L
        private const val GATE_THROTTLE = 2_500L
        private const val UNSTAFFED_NOTICE_EVERY = 30 * 60_000L

        fun start(context: Context) {
            if (!context.velvet.door.value.onboarded) return
            runCatching { ContextCompat.startForegroundService(context, Intent(context, GuardService::class.java)) }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, GuardService::class.java))
        }
    }
}
