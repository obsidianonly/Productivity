package com.velvetrope.core

/** The longer you keep coming back today, the longer the rope stays up. */
object StickyDoor {
    val STEPS = listOf(0, 5, 15, 30, 45, 60)

    fun waitSeconds(entriesToday: Int, tier: Tier, pushed: Boolean = false): Int {
        var step = entriesToday
        step += when (tier) {
            Tier.LEGEND -> -2
            Tier.VIP -> -1
            Tier.THIN_ICE, Tier.BLACKLISTED -> 1
            Tier.REGULAR -> 0
        }
        if (pushed) step += 1
        return STEPS[step.coerceIn(0, STEPS.lastIndex)]
    }
}

/** What the bouncer offers when you ask for [requested] minutes. */
object Negotiator {
    val CHOICES = listOf(2, 5, 10, 20)

    fun counterOffer(requested: Int, tier: Tier, entriesToday: Int): Int = when (tier) {
        Tier.LEGEND, Tier.VIP -> requested
        Tier.REGULAR -> if (entriesToday < 3) requested else minOf(requested, 5)
        Tier.THIN_ICE -> maxOf(2, requested / 2)
        Tier.BLACKLISTED -> 2
    }
}
