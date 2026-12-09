package com.velvetrope.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class MomentsTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private val app = "com.zhiliaoapp.musically"
    private fun at(hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, 9, hour, minute).atZone(zone).toInstant().toEpochMilli()

    private fun greet(state: DoorState, hour: Int, minute: Int = 0) = Moments.greeting(state, at(hour, minute), zone)

    @Test fun plainAfternoonGreeting() = assertEquals(Situation.GREETING, greet(DoorState(trust = 60), 14))

    @Test fun timeOfDay() {
        val s = DoorState(trust = 60)
        assertEquals(Situation.LATE_NIGHT, greet(s, 23))
        assertEquals(Situation.LATE_NIGHT, greet(s, 0))
        assertEquals(Situation.LATE_NIGHT, greet(s, 4, 59))
        assertEquals(Situation.EARLY_MORNING, greet(s, 5))
        assertEquals(Situation.EARLY_MORNING, greet(s, 8, 59))
        assertEquals(Situation.GREETING, greet(s, 9))
        assertEquals(Situation.GREETING, greet(s, 22, 59))
    }

    @Test fun tierWelcomes() {
        assertEquals(Situation.LEGEND_WELCOME, greet(DoorState(trust = 97), 14))
        assertEquals(Situation.VIP_WELCOME, greet(DoorState(trust = 80), 14))
        assertEquals(Situation.BLACKLIST_WELCOME, greet(DoorState(trust = 5), 14))
    }

    @Test fun timeOfDayBeatsTheTierWelcome() = assertEquals(Situation.LATE_NIGHT, greet(DoorState(trust = 97), 1))

    @Test fun atRiskBeatsTimeOfDay() {
        assertEquals(Situation.AT_RISK, greet(DoorState(trust = 72), 14))
        assertEquals(Situation.AT_RISK, greet(DoorState(trust = 72), 23))
    }

    @Test fun quickReturnBeatsEverything() {
        val left = DoorEvent(at(14, 0), EventType.WALKED_AWAY, app)
        val s = DoorState(trust = 72, events = listOf(left))
        assertEquals(Situation.QUICK_RETURN, greet(s, 14, 4))
        assertEquals(Situation.AT_RISK, greet(s, 14, 6))
    }

    @Test fun quickReturnCountsLeavingOnTime() {
        val kept = DoorEvent(at(14, 0), EventType.PROMISE_KEPT, app)
        assertEquals(Situation.QUICK_RETURN, greet(DoorState(events = listOf(kept)), 14, 2))
        val entered = DoorEvent(at(14, 0), EventType.ENTERED, app)
        assertEquals(Situation.GREETING, greet(DoorState(events = listOf(entered)), 14, 2))
    }

    @Test fun walkAwayStreakFromTheThird() {
        assertEquals(Situation.WALK_AWAY, Moments.walkAway(1))
        assertEquals(Situation.WALK_AWAY, Moments.walkAway(2))
        assertEquals(Situation.WALK_AWAY_STREAK, Moments.walkAway(3))
        assertEquals(Situation.WALK_AWAY_STREAK, Moments.walkAway(8))
    }

    @Test fun homeWarnsWhenAtRisk() {
        assertEquals(Situation.AT_RISK, Moments.home(DoorState(trust = 71)))
        assertEquals(Situation.HOME_GREETING, Moments.home(DoorState(trust = 80)))
    }
}

class TierChangeTest {
    @Test fun nothingBeforeTheFirstCardIsSeen() = assertNull(TierChange.pending(DoorState(trust = 80)))

    @Test fun nothingWhenTheCardMatches() = assertNull(TierChange.pending(DoorState(trust = 80, cardTier = Tier.VIP)))

    @Test fun promotion() {
        val change = TierChange.pending(DoorState(trust = 72, cardTier = Tier.REGULAR))
        assertEquals(TierChange(Tier.REGULAR, Tier.VIP), change)
        assertTrue(change!!.promoted)
    }

    @Test fun demotionCanSkipATier() {
        val change = TierChange.pending(DoorState(trust = 35, cardTier = Tier.VIP))
        assertEquals(TierChange(Tier.VIP, Tier.THIN_ICE), change)
        assertFalse(change!!.promoted)
    }
}

class PerksTest {
    @Test fun everyTierListsWhatItGets() {
        Tier.entries.forEach { assertTrue(Perks.of(it).size >= 2, "$it") }
    }

    @Test fun legendIsMoreThanVip() {
        assertTrue(Perks.of(Tier.LEGEND) != Perks.of(Tier.VIP))
    }
}
