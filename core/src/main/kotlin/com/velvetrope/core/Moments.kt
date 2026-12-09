package com.velvetrope.core

import java.time.Instant
import java.time.ZoneId

/** Picks which kind of line fits the moment; each persona's script supplies the words. */
object Moments {
    /** Coming back this soon after leaving gets a "you just left" line. */
    const val QUICK_RETURN_MILLIS = 5 * 60_000L

    /** From this many walk-aways in a day, the bouncer starts counting them out loud. */
    const val STREAK_FROM = 3

    private val LEFT = setOf(EventType.WALKED_AWAY, EventType.PROMISE_KEPT, EventType.LEFT_IN_GRACE)

    /**
     * The bouncer's first line at the door. What just happened comes first, then a warning about
     * the card, then the hour, then the welcome that comes with the card.
     */
    fun greeting(state: DoorState, now: Long, zone: ZoneId): Situation {
        val lastLeft = state.events.lastOrNull { it.type in LEFT }
        if (lastLeft != null && now - lastLeft.at in 0..QUICK_RETURN_MILLIS) return Situation.QUICK_RETURN
        if (Trust.atRisk(state.trust)) return Situation.AT_RISK
        val hour = Instant.ofEpochMilli(now).atZone(zone).hour
        if (hour >= 23 || hour < 5) return Situation.LATE_NIGHT
        if (hour < 9) return Situation.EARLY_MORNING
        return when (state.tier) {
            Tier.LEGEND -> Situation.LEGEND_WELCOME
            Tier.VIP -> Situation.VIP_WELCOME
            Tier.BLACKLISTED -> Situation.BLACKLIST_WELCOME
            else -> Situation.GREETING
        }
    }

    /** [walkAwaysToday] includes the one just made. */
    fun walkAway(walkAwaysToday: Int): Situation =
        if (walkAwaysToday >= STREAK_FROM) Situation.WALK_AWAY_STREAK else Situation.WALK_AWAY

    fun home(state: DoorState): Situation =
        if (Trust.atRisk(state.trust)) Situation.AT_RISK else Situation.HOME_GREETING
}
