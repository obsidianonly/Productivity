package com.velvetrope.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class LimitsTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private val tiktok = "com.zhiliaoapp.musically"
    private val insta = "com.instagram.android"
    private fun at(day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    private val engine = DoorEngine(zone)

    private fun visit(s: DoorState, app: String, minutes: Int, now: Long) =
        engine.enter(s, app, Excuses.BORED, requested = minutes, granted = minutes, pushed = false, now = now)

    @Test fun usedTodayCountsPassesAndExtensionsForThatAppOnly() {
        var s = DoorState(dailyLimits = mapOf(tiktok to 30))
        s = visit(s, tiktok, 20, at(9, 23))           // yesterday: not counted
        s = visit(s, tiktok, 10, at(10, 9))
        s = engine.extend(s, tiktok, at(10, 9, 11))   // +2
        s = visit(s, insta, 20, at(10, 10))           // other app
        s = visit(s, tiktok, 5, at(10, 12))
        assertEquals(17, DailyLimit.usedToday(s, tiktok, engine, at(10, 13)))
        assertEquals(13, DailyLimit.left(s, tiktok, engine, at(10, 13)))
        assertNull(DailyLimit.left(s, insta, engine, at(10, 13)))
    }

    @Test fun leftNeverGoesBelowZero() {
        var s = DoorState(dailyLimits = mapOf(tiktok to 15))
        s = visit(s, tiktok, 20, at(10, 9))
        assertEquals(0, DailyLimit.left(s, tiktok, engine, at(10, 10)))
        assertTrue(DailyLimit.isSpent(s, tiktok, engine, at(10, 10)))
        assertFalse(DailyLimit.isSpent(s, tiktok, engine, at(11, 8)))
    }

    @Test fun offerIsTrimmedToWhatIsLeft() {
        assertEquals(10, DailyLimit.offer(tierOffer = 10, left = null))
        assertEquals(10, DailyLimit.offer(tierOffer = 10, left = 25))
        assertEquals(7, DailyLimit.offer(tierOffer = 10, left = 7))
    }

    @Test fun pushingGetsAtMostFiveMinutesPastTheLimit() {
        assertEquals(20, DailyLimit.pushGrant(requested = 20, left = null))
        assertEquals(5, DailyLimit.pushGrant(requested = 20, left = 0))
        assertEquals(2, DailyLimit.pushGrant(requested = 2, left = 0))
        assertEquals(12, DailyLimit.pushGrant(requested = 20, left = 7))
    }

    @Test fun lockdownClearsPassesAndShutsTheDoorUntilItEnds() {
        var s = visit(DoorState(), tiktok, 10, at(10, 9))
        s = engine.startLockdown(s, hours = 2, now = at(10, 9, 5))
        assertTrue(s.passes.isEmpty())
        assertEquals(at(10, 11, 5), s.lockdownUntil)
        assertEquals(EventType.LOCKDOWN, s.events.last().type)
        assertEquals(120, s.events.last().minutes)
        assertEquals(60, s.trust)
        assertTrue(Lockdown.isOn(s, at(10, 11, 4)))
        assertFalse(Lockdown.isOn(s, at(10, 11, 5)))
        assertEquals(30 * 60_000L, Lockdown.millisLeft(s, at(10, 10, 35)))
        assertEquals(0L, Lockdown.millisLeft(s, at(10, 12)))
    }

    @Test fun endingLockdownEarlyCostsTenTrust() {
        var s = engine.startLockdown(DoorState(), hours = 4, now = at(10, 9))
        s = engine.endLockdownEarly(s, at(10, 10))
        assertNull(s.lockdownUntil)
        assertEquals(50, s.trust)
        assertEquals(EventType.LOCKDOWN_BROKEN, s.events.last().type)
        assertEquals(TrustEvent.LOCKDOWN_BROKEN.delta, s.events.last().trustDelta)
        assertFalse(Lockdown.isOn(s, at(10, 10)))
    }

    @Test fun endingAFinishedLockdownIsFree() {
        var s = engine.startLockdown(DoorState(), hours = 1, now = at(10, 9))
        s = engine.endLockdownEarly(s, at(10, 11))
        assertNull(s.lockdownUntil)
        assertEquals(60, s.trust)
        assertEquals(EventType.LOCKDOWN, s.events.last().type)
    }

    @Test fun newFieldsSurviveTheCodec() {
        val s = DoorState(dailyLimits = mapOf(tiktok to 45), lockdownUntil = 1234L)
        assertEquals(s, DoorCodec.decode(DoorCodec.encode(s)))
        val old = DoorCodec.decode("""{"onboarded":true}""")
        assertEquals(emptyMap(), old?.dailyLimits)
        assertNull(old?.lockdownUntil)
    }
}
