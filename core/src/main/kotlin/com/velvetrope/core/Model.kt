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

/** How the bouncer gets in front of a guarded app. */
@Serializable
enum class DoorMode {
    /** Uses "Display over other apps" to put the gate on top of the app the moment it opens. */
    MAIN,

    /** No overlay at all: home-screen door shortcuts, and back-door entries are caught after the fact. */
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

    fun custom(text: String): Excuse {
        val label = text.trim().replace(Regex("\\s+"), " ")
        return Excuse("custom:" + label.lowercase(), label)
    }
}

@Serializable
enum class EventType { ENTERED, WALKED_AWAY, PROMISE_KEPT, LEFT_IN_GRACE, EXTENDED, PROMISE_BROKEN, BACK_DOOR }

@Serializable
data class DoorEvent(
    val at: Long,
    val type: EventType,
    val app: String,
    val excuseKey: String? = null,
    val excuseLabel: String? = null,
    /** Minutes granted, for ENTERED and EXTENDED. */
    val minutes: Int? = null,
    /** Minutes asked for, for ENTERED. */
    val requested: Int? = null,
    val pushed: Boolean = false,
    val trustDelta: Int = 0,
    /** BACK_DOOR only: still inside after the last back-door window, not a new sneak. */
    val again: Boolean = false,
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
    /** A back-door window given when a shift started with the user already inside: no penalty for it. */
    val quiet: Boolean = false,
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
    WALKED_AWAY(4),
    PROMISE_KEPT(3),
    LEFT_IN_GRACE(1),
    PUSHED(-2),
    EXTENDED(-3),
    BACK_DOOR(-5),
    PROMISE_BROKEN(-8),
}

object Trust {
    const val START = 60
    fun apply(score: Int, event: TrustEvent): Int = clamp(score + event.delta)
    fun clamp(score: Int): Int = score.coerceIn(0, 100)
}
