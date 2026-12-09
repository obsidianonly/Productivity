package com.velvetrope.core

/** The card moved since the user last looked at it. */
data class TierChange(val from: Tier, val to: Tier) {
    val promoted: Boolean get() = to.ordinal > from.ordinal

    companion object {
        fun pending(state: DoorState): TierChange? {
            val seen = state.cardTier ?: return null
            return if (seen == state.tier) null else TierChange(seen, state.tier)
        }
    }
}

/** What each card means at the door, in plain words. Kept in step with [StickyDoor] and [Negotiator]. */
object Perks {
    fun of(tier: Tier): List<String> = when (tier) {
        Tier.LEGEND -> listOf("Shortest line in the house", "Full minutes, every time", "A Legend's welcome")
        Tier.VIP -> listOf("Shorter line", "Full minutes, every time", "VIP welcome")
        Tier.REGULAR -> listOf("Normal line", "Full minutes for 3 visits a day, then 5")
        Tier.THIN_ICE -> listOf("Longer line", "Half the minutes you ask for")
        Tier.BLACKLISTED -> listOf("Longer line", "2 minutes, whatever you ask")
    }
}
