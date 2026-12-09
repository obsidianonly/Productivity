package com.velvetrope.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class TrustTest {
    @Test fun startsAtSixty() = assertEquals(60, Trust.START)

    @Test fun appliesDeltas() {
        assertEquals(63, Trust.apply(60, TrustEvent.WALKED_AWAY))
        assertEquals(61, Trust.apply(60, TrustEvent.PROMISE_KEPT))
        assertEquals(60, Trust.apply(60, TrustEvent.LEFT_IN_GRACE))
        assertEquals(58, Trust.apply(60, TrustEvent.BUSY_DAY))
        assertEquals(57, Trust.apply(60, TrustEvent.PUSHED))
        assertEquals(56, Trust.apply(60, TrustEvent.EXTENDED))
        assertEquals(54, Trust.apply(60, TrustEvent.BACK_DOOR))
        assertEquals(50, Trust.apply(60, TrustEvent.PROMISE_BROKEN))
    }

    @Test fun signedPointsUseARealMinus() {
        assertEquals("+3", Trust.signed(3))
        assertEquals("−10", Trust.signed(-10))
        assertEquals("0", Trust.signed(0))
    }

    @Test fun atRiskWithinFivePointsOfTheTierBelow() {
        assertTrue(Trust.atRisk(70))
        assertTrue(Trust.atRisk(74))
        assertFalse(Trust.atRisk(75))
        assertTrue(Trust.atRisk(90))
        assertFalse(Trust.atRisk(95))
        assertTrue(Trust.atRisk(44))
        assertFalse(Trust.atRisk(60))
        assertTrue(Trust.atRisk(20))
        // Nothing below Blacklisted to fall to.
        assertFalse(Trust.atRisk(0))
        assertFalse(Trust.atRisk(19))
    }

    @Test fun pointsBeforeTheDrop() {
        assertEquals(3, Trust.pointsToDrop(72))
        assertEquals(1, Trust.pointsToDrop(70))
        assertNull(Trust.pointsToDrop(10))
    }

    @Test fun clampsToRange() {
        assertEquals(100, Trust.apply(99, TrustEvent.WALKED_AWAY))
        assertEquals(0, Trust.apply(3, TrustEvent.PROMISE_BROKEN))
    }

    @Test fun tierBoundaries() {
        assertEquals(Tier.BLACKLISTED, Tier.of(0))
        assertEquals(Tier.BLACKLISTED, Tier.of(19))
        assertEquals(Tier.THIN_ICE, Tier.of(20))
        assertEquals(Tier.THIN_ICE, Tier.of(39))
        assertEquals(Tier.REGULAR, Tier.of(40))
        assertEquals(Tier.REGULAR, Tier.of(69))
        assertEquals(Tier.VIP, Tier.of(70))
        assertEquals(Tier.VIP, Tier.of(89))
        assertEquals(Tier.LEGEND, Tier.of(90))
        assertEquals(Tier.LEGEND, Tier.of(100))
    }

    @Test fun progressWithinTier() {
        assertEquals(0f, Tier.progress(40))
        assertEquals(0.5f, Tier.progress(55))
        assertEquals(1f, Tier.progress(100))
    }
}

class StickyDoorTest {
    @Test fun growsWithEntriesForRegulars() {
        val waits = (0..7).map { StickyDoor.waitSeconds(it, Tier.REGULAR) }
        assertEquals(listOf(0, 5, 15, 30, 45, 60, 60, 60), waits)
    }

    @Test fun vipGetsOneStepLower() {
        assertEquals(0, StickyDoor.waitSeconds(0, Tier.VIP))
        assertEquals(0, StickyDoor.waitSeconds(1, Tier.VIP))
        assertEquals(5, StickyDoor.waitSeconds(2, Tier.VIP))
    }

    @Test fun legendGetsTwoStepsLower() {
        assertEquals(0, StickyDoor.waitSeconds(2, Tier.LEGEND))
        assertEquals(5, StickyDoor.waitSeconds(3, Tier.LEGEND))
        assertEquals(60, StickyDoor.waitSeconds(9, Tier.LEGEND))
    }

    @Test fun thinIceAndBlacklistedGetOneStepHigher() {
        assertEquals(5, StickyDoor.waitSeconds(0, Tier.THIN_ICE))
        assertEquals(15, StickyDoor.waitSeconds(1, Tier.BLACKLISTED))
    }

    @Test fun pushingAddsAStep() {
        assertEquals(5, StickyDoor.waitSeconds(0, Tier.REGULAR, pushed = true))
        assertEquals(60, StickyDoor.waitSeconds(5, Tier.REGULAR, pushed = true))
    }
}

class NegotiatorTest {
    @Test fun vipAndLegendGetWhatTheyAsk() {
        assertEquals(20, Negotiator.counterOffer(20, Tier.VIP, entriesToday = 9))
        assertEquals(10, Negotiator.counterOffer(10, Tier.LEGEND, entriesToday = 0))
    }

    @Test fun regularsAreCappedAfterThreeVisits() {
        assertEquals(20, Negotiator.counterOffer(20, Tier.REGULAR, entriesToday = 2))
        assertEquals(5, Negotiator.counterOffer(20, Tier.REGULAR, entriesToday = 3))
        assertEquals(2, Negotiator.counterOffer(2, Tier.REGULAR, entriesToday = 3))
    }

    @Test fun thinIceGetsHalfButAtLeastTwo() {
        assertEquals(5, Negotiator.counterOffer(10, Tier.THIN_ICE, 0))
        assertEquals(2, Negotiator.counterOffer(2, Tier.THIN_ICE, 0))
        assertEquals(2, Negotiator.counterOffer(5, Tier.THIN_ICE, 0))
    }

    @Test fun blacklistedAlwaysGetTwo() {
        assertEquals(2, Negotiator.counterOffer(20, Tier.BLACKLISTED, 0))
    }
}

class ExcuseTest {
    @Test fun customExcuseKeysAreNormalised() {
        val a = Excuses.custom("  Need to check   the GROUP chat ")
        val b = Excuses.custom("need to check the group chat")
        assertEquals(a.key, b.key)
        assertEquals("Need to check the GROUP chat", a.label)
    }

    @Test fun presetsAreStable() {
        assertEquals(
            listOf("just5", "bored", "replying", "work", "checking"),
            Excuses.presets.map { it.key },
        )
    }
}
