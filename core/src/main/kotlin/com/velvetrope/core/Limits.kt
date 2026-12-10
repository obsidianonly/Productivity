package com.velvetrope.core

/** A cap, set per app, on how many minutes of passes it can get in one day. */
object DailyLimit {
    val OPTIONS = listOf(15, 30, 45, 60, 90, 120)

    /** Pushing past the limit gets this many extra minutes at most. */
    const val PUSH_PAST = 5

    /** Minutes granted to [app] today: every pass plus every "two more minutes". */
    fun usedToday(state: DoorState, app: String, engine: DoorEngine, now: Long): Int =
        state.events
            .filter { it.app == app && (it.type == EventType.ENTERED || it.type == EventType.EXTENDED) && engine.sameDay(it.at, now) }
            .sumOf { it.minutes ?: 0 }

    /** Minutes left today, or null when [app] has no limit. */
    fun left(state: DoorState, app: String, engine: DoorEngine, now: Long): Int? =
        state.dailyLimits[app]?.let { (it - usedToday(state, app, engine, now)).coerceAtLeast(0) }

    fun isSpent(state: DoorState, app: String, engine: DoorEngine, now: Long): Boolean = left(state, app, engine, now) == 0

    /** The bouncer's offer, trimmed to what is left today. */
    fun offer(tierOffer: Int, left: Int?): Int = if (left == null) tierOffer else minOf(tierOffer, left)

    /** What pushing gets: everything asked for, or with a limit, [PUSH_PAST] minutes past it at most. */
    fun pushGrant(requested: Int, left: Int?): Int = if (left == null) requested else minOf(requested, left + PUSH_PAST)
}

/** Every guarded app shut for a few hours, whatever the door hours say. */
object Lockdown {
    val HOURS = listOf(1, 2, 4, 8)

    fun isOn(state: DoorState, now: Long): Boolean = state.lockdownUntil?.let { now < it } ?: false

    fun millisLeft(state: DoorState, now: Long): Long = ((state.lockdownUntil ?: now) - now).coerceAtLeast(0)
}
