package com.velvetrope.core

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

data class ExpiryOutcome(val kind: Kind, val state: DoorState) {
    enum class Kind {
        /** Left before the pass ran out. */
        KEPT,

        /** Still inside: show the "time's up" gate. */
        TIMES_UP,

        /** Back-door window ran out and they are still inside. */
        BACK_DOOR_AGAIN,

        /** Nothing to report. */
        QUIET,
    }
}

/**
 * Every state change the door can make. Pure functions: state in, state out.
 * Times are epoch milliseconds; "today" is the local date in [zone].
 */
class DoorEngine(
    private val zone: ZoneId,
    private val graceMillis: Long = 60_000,
    private val backDoorWindowMillis: Long = 5 * 60_000,
) {
    fun hasValidPass(state: DoorState, app: String, now: Long): Boolean =
        state.passes[app]?.let { now < it.expiresAt } ?: false

    fun entriesToday(state: DoorState, now: Long): Int =
        state.events.count { it.type == EventType.ENTERED && sameDay(it.at, now) }

    fun walkAwaysToday(state: DoorState, now: Long): Int =
        state.events.count { it.type == EventType.WALKED_AWAY && sameDay(it.at, now) }

    fun excuseCountToday(state: DoorState, excuseKey: String, now: Long): Int =
        state.events.count { it.type == EventType.ENTERED && it.excuseKey == excuseKey && sameDay(it.at, now) }

    fun eventsToday(state: DoorState, now: Long): List<DoorEvent> = state.events.filter { sameDay(it.at, now) }

    fun enter(
        state: DoorState,
        app: String,
        excuse: Excuse,
        requested: Int,
        granted: Int,
        pushed: Boolean,
        now: Long,
    ): DoorState {
        val pass = Pass(app, now, now + granted * MINUTE, granted, excuse.key)
        val event = DoorEvent(
            at = now, type = EventType.ENTERED, app = app,
            excuseKey = excuse.key, excuseLabel = excuse.label,
            minutes = granted, requested = requested, pushed = pushed,
            trustDelta = if (pushed) TrustEvent.PUSHED.delta else 0,
        )
        return record(state.copy(passes = state.passes + (app to pass)), event, now)
    }

    /** Walking away earns trust, but only the first [WALK_AWAY_REWARDS_PER_DAY] times a day, so it can't be farmed. */
    fun walkAway(state: DoorState, app: String, excuse: Excuse?, now: Long): DoorState {
        val rewarded = state.events.count { it.type == EventType.WALKED_AWAY && it.trustDelta > 0 && sameDay(it.at, now) }
        val delta = if (rewarded < WALK_AWAY_REWARDS_PER_DAY) TrustEvent.WALKED_AWAY.delta else 0
        return record(state, DoorEvent(now, EventType.WALKED_AWAY, app, excuse?.key, excuse?.label, trustDelta = delta), now)
    }

    /** Call once when a pass reaches its expiry time. */
    fun onExpiry(state: DoorState, app: String, stillInside: Boolean, now: Long): ExpiryOutcome {
        val pass = state.passes[app] ?: return ExpiryOutcome(ExpiryOutcome.Kind.QUIET, state)
        if (pass.backDoor) {
            if (!stillInside) return ExpiryOutcome(ExpiryOutcome.Kind.QUIET, state.copy(passes = state.passes - app))
            return ExpiryOutcome(ExpiryOutcome.Kind.BACK_DOOR_AGAIN, backDoor(state, app, now, again = !pass.quiet))
        }
        if (!stillInside) {
            val event = DoorEvent(now, EventType.PROMISE_KEPT, app, pass.excuseKey, minutes = pass.minutes, trustDelta = TrustEvent.PROMISE_KEPT.delta)
            return ExpiryOutcome(ExpiryOutcome.Kind.KEPT, record(state.copy(passes = state.passes - app), event, now))
        }
        val shown = pass.copy(timesUpShown = true)
        return ExpiryOutcome(ExpiryOutcome.Kind.TIMES_UP, state.copy(passes = state.passes + (app to shown)))
    }

    /** The user left (or tapped "I'm out") after the time's-up gate. */
    fun leaveAfterTimesUp(state: DoorState, app: String, now: Long): DoorState {
        val pass = state.passes[app] ?: return state
        val inGrace = now - pass.expiresAt <= graceMillis
        val type = if (inGrace) EventType.LEFT_IN_GRACE else EventType.PROMISE_BROKEN
        val delta = if (inGrace) TrustEvent.LEFT_IN_GRACE.delta else TrustEvent.PROMISE_BROKEN.delta
        return record(state.copy(passes = state.passes - app), DoorEvent(now, type, app, pass.excuseKey, minutes = pass.minutes, trustDelta = delta), now)
    }

    /** Returns the new state if the user stayed past the grace period, else null. */
    fun checkBroken(state: DoorState, app: String, now: Long): DoorState? {
        val pass = state.passes[app] ?: return null
        if (!pass.timesUpShown || now <= pass.expiresAt + graceMillis) return null
        val event = DoorEvent(now, EventType.PROMISE_BROKEN, app, pass.excuseKey, minutes = pass.minutes, trustDelta = TrustEvent.PROMISE_BROKEN.delta)
        return record(state.copy(passes = state.passes - app), event, now)
    }

    /** "Two more minutes." */
    fun extend(state: DoorState, app: String, now: Long, minutes: Int = 2): DoorState {
        val pass = state.passes[app] ?: return state
        val renewed = pass.copy(expiresAt = now + minutes * MINUTE, minutes = minutes, extended = true, timesUpShown = false)
        val event = DoorEvent(now, EventType.EXTENDED, app, pass.excuseKey, minutes = minutes, trustDelta = TrustEvent.EXTENDED.delta)
        return record(state.copy(passes = state.passes + (app to renewed)), event, now)
    }

    /** Opened a guarded app without going through the door (bank-safe mode). */
    fun backDoor(state: DoorState, app: String, now: Long, again: Boolean = false): DoorState {
        val window = Pass(app, now, now + backDoorWindowMillis, minutes = 0, backDoor = true)
        val event = DoorEvent(now, EventType.BACK_DOOR, app, trustDelta = TrustEvent.BACK_DOOR.delta, again = again)
        return record(state.copy(passes = state.passes + (app to window)), event, now)
    }

    /**
     * A shift started while the user was already inside [app] (bank-safe door): a few minutes to
     * finish up, with no penalty. Staying past it counts as a normal back-door entry.
     */
    fun quietWindow(state: DoorState, app: String, now: Long): DoorState {
        val window = Pass(app, now, now + backDoorWindowMillis, minutes = 0, backDoor = true, quiet = true)
        return state.copy(passes = state.passes + (app to window))
    }

    fun sameDay(a: Long, b: Long): Boolean = localDate(a) == localDate(b)

    fun localDate(millis: Long): LocalDate = Instant.ofEpochMilli(millis).atZone(zone).toLocalDate()

    private fun record(state: DoorState, event: DoorEvent, now: Long): DoorState = state.copy(
        trust = Trust.clamp(state.trust + event.trustDelta),
        events = state.events.filter { now - it.at <= RETENTION } + event,
    )

    companion object {
        const val MINUTE = 60_000L
        const val RETENTION = 35L * 24 * 60 * MINUTE
        const val WALK_AWAY_REWARDS_PER_DAY = 5
    }
}
