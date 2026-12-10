package com.velvetrope.core

import kotlinx.serialization.Serializable

/** The four bouncers. Same rules, different voice. */
@Serializable
enum class Persona(val displayName: String, val title: String, val emoji: String, val tagline: String) {
    BIG_MO("Big Mo", "The Club Bouncer", "🕶️", "Deadpan. Huge. Has seen every excuse."),
    NANA("Nana", "The Disappointed Grandma", "👵", "Not angry. Just disappointed."),
    SARGE("Sarge", "The Drill Sergeant", "🎖️", "Loud. Proud. Hates doomscrolling."),
    AMBROSE("Ambrose", "The Butler", "🎩", "Impeccably polite. Devastatingly dry."),
}

/**
 * How the bouncer gets in front of a guarded app. Only [MAIN] is used now; [BANK_SAFE] stays so
 * that phones which saved it can still read their state (it is switched to [MAIN] on load).
 */
@Serializable
enum class DoorMode {
    /** Uses "Display over other apps" to put the gate on top of the app the moment it opens. */
    MAIN,

    /** Retired: home-screen door shortcuts with no overlay. */
    BANK_SAFE,
}

@Serializable
data class Excuse(val key: String, val label: String)

object Excuses {
    val JUST_FIVE = Excuse("just5", "Just 5 minutes")
    val BORED = Excuse("bored", "I'm bored")
    val REPLYING = Excuse("replying", "Replying to someone")
    val WORK = Excuse("work", "Work thing")
    val CHECKING = Excuse("checking", "Checking one thing")

    val presets = listOf(JUST_FIVE, BORED, REPLYING, WORK, CHECKING)

    /** Not a choice on the door: what's on file when someone pushes past their daily limit. */
    val PAST_LIMIT = Excuse("pastlimit", "Past my limit")

    fun custom(text: String): Excuse {
        val label = text.trim().replace(Regex("\\s+"), " ")
        return Excuse("custom:" + label.lowercase(), label)
    }
}

@Serializable
enum class EventType {
    ENTERED, WALKED_AWAY, PROMISE_KEPT, LEFT_IN_GRACE, EXTENDED, PROMISE_BROKEN, BACK_DOOR,

    /** The user locked every guarded app; [DoorEvent.minutes] is how long for. Not tied to one app. */
    LOCKDOWN,

    /** The user ended a lockdown before its time. Not tied to one app. */
    LOCKDOWN_BROKEN,
}

@Serializable
data class DoorEvent(
    val at: Long,
    val type: EventType,
    val app: String,
    val excuseKey: String? = null,
    val excuseLabel: String? = null,
    /** Minutes granted, for ENTERED and EXTENDED; the length, for LOCKDOWN. */
    val minutes: Int? = null,
    /** Minutes asked for, for ENTERED. */
    val requested: Int? = null,
    val pushed: Boolean = false,
    val trustDelta: Int = 0,
    /** BACK_DOOR only: still inside after the last back-door window, not a new sneak. */
    val again: Boolean = false,
    /** ENTERED only: one visit too many today, so it cost trust. */
    val busy: Boolean = false,
)

/** Permission to be inside one guarded app until [expiresAt]. */
@Serializable
data class Pass(
    val app: String,
    val grantedAt: Long,
    val expiresAt: Long,
    val minutes: Int,
    val excuseKey: String = "",
    val extended: Boolean = false,
    /** The "time's up" gate was shown and the user has not left yet. */
    val timesUpShown: Boolean = false,
    /** Not a real pass: a quiet window after a back-door entry so the user isn't penalised every second. */
    val backDoor: Boolean = false,
)

@Serializable
data class DoorState(
    val onboarded: Boolean = false,
    val persona: Persona = Persona.BIG_MO,
    /** Package names the bouncer guards. */
    val guestList: Set<String> = emptySet(),
    val doorMode: DoorMode = DoorMode.MAIN,
    val trust: Int = Trust.START,
    val passes: Map<String, Pass> = emptyMap(),
    val events: List<DoorEvent> = emptyList(),
    /** When the bouncer is on duty. */
    val schedule: Schedule = Schedule(),
    /** The user's own excuses, at most [ExcuseBook.CAPACITY]. */
    val excuseBook: List<SavedExcuse> = emptyList(),
    /** The book was filled from history once (for people upgrading from the first version). */
    val bookSeeded: Boolean = false,
    /** The tier on the card the user last saw; a different [tier] means a promotion or demotion to show. */
    val cardTier: Tier? = null,
    /** Minutes one visit to each guarded app usually lasted before the Bouncer, measured once. */
    val visitBaseline: Map<String, Int> = emptyMap(),
    /** When time-back counting began (the first baselines were measured). */
    val ledgerSince: Long? = null,
    /** Weekly time-back goal in minutes, or null for none. */
    val weeklyGoalMinutes: Int? = null,
    /** The week (epoch day of its Monday) whose goal was already celebrated. */
    val goalCelebratedWeek: Long? = null,
    /** Most minutes of passes each guarded app can get in one day; apps not listed have no limit. */
    val dailyLimits: Map<String, Int> = emptyMap(),
    /** Every guarded app stays shut until this time, door hours or not. */
    val lockdownUntil: Long? = null,
    /** Small door sounds (never while the phone is on vibrate or silent). */
    val sounds: Boolean = true,
    /** A nudge when the rope opens or the door says no. */
    val haptics: Boolean = true,
    /** Local epoch day each research moment was last shown on (see [ResearchMoments]). */
    val factDays: Map<String, Long> = emptyMap(),
) {
    val tier: Tier get() = Tier.of(trust)
}

enum class Tier(val label: String, val minScore: Int) {
    BLACKLISTED("Blacklisted", 0),
    THIN_ICE("On Thin Ice", 20),
    REGULAR("Regular", 40),
    VIP("VIP", 70),
    LEGEND("Legend", 90);

    val next: Tier? get() = entries.getOrNull(ordinal + 1)
    val previous: Tier? get() = entries.getOrNull(ordinal - 1)

    companion object {
        fun of(score: Int): Tier = entries.last { score >= it.minScore }

        /** 0..1 position of [score] inside its tier, for the status meter. */
        fun progress(score: Int): Float {
            val tier = of(score)
            val top = tier.next?.minScore ?: 100
            val span = (top - tier.minScore).coerceAtLeast(1)
            return ((score - tier.minScore).toFloat() / span).coerceIn(0f, 1f)
        }
    }
}

enum class TrustEvent(val delta: Int) {
    WALKED_AWAY(3),
    PROMISE_KEPT(1),
    LEFT_IN_GRACE(0),
    /** Going in again after [Trust.FREE_VISITS_PER_DAY] visits in one day. */
    BUSY_DAY(-2),
    PUSHED(-3),
    EXTENDED(-4),
    BACK_DOOR(-6),
    PROMISE_BROKEN(-10),
    /** Ending a lockdown before its time. */
    LOCKDOWN_BROKEN(-10),
}

/**
 * Trust is slow to earn and quick to lose: good moves add up to [DAILY_GAIN_CAP] a day at most,
 * while losses are never capped.
 */
object Trust {
    const val START = 60
    const val DAILY_GAIN_CAP = 5
    const val FREE_VISITS_PER_DAY = 4
    /** Within this many points of the tier below, the card is at risk. */
    const val AT_RISK_MARGIN = 5

    fun apply(score: Int, event: TrustEvent): Int = clamp(score + event.delta)

    /** "+3", "−10" (with a real minus sign), "0". */
    fun signed(delta: Int): String = when {
        delta > 0 -> "+$delta"
        delta < 0 -> "−${-delta}"
        else -> "0"
    }

    /** Losing this many points drops the card a tier; null when there is no tier below. */
    fun pointsToDrop(score: Int): Int? {
        val tier = Tier.of(score)
        if (tier.previous == null) return null
        return score - tier.minScore + 1
    }

    fun atRisk(score: Int): Boolean = pointsToDrop(score)?.let { it <= AT_RISK_MARGIN } ?: false

    fun clamp(score: Int): Int = score.coerceIn(0, 100)
}
