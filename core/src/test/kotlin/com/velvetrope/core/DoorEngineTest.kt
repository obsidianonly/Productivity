package com.velvetrope.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class DoorEngineTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private val tiktok = "com.zhiliaoapp.musically"
    private val insta = "com.instagram.android"
    private fun at(day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    private val engine = DoorEngine(zone)
    private val start = DoorState()

    @Test fun enterCreatesPassAndEvent() {
        val s = engine.enter(start, tiktok, Excuses.JUST_FIVE, requested = 5, granted = 5, pushed = false, now = at(8, 21))
        val pass = assertNotNull(s.passes[tiktok])
        assertEquals(at(8, 21, 5), pass.expiresAt)
        assertEquals(EventType.ENTERED, s.events.last().type)
        assertEquals(60, s.trust)
        assertTrue(engine.hasValidPass(s, tiktok, at(8, 21, 4)))
        assertFalse(engine.hasValidPass(s, tiktok, at(8, 21, 5)))
        assertFalse(engine.hasValidPass(s, insta, at(8, 21, 1)))
    }

    @Test fun pushingCostsTrust() {
        val s = engine.enter(start, tiktok, Excuses.BORED, requested = 20, granted = 20, pushed = true, now = at(8, 21))
        assertEquals(58, s.trust)
        assertEquals(-2, s.events.last().trustDelta)
        assertTrue(s.events.last().pushed)
    }

    @Test fun countsEntriesAndExcusesPerLocalDay() {
        var s = start
        s = engine.enter(s, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(7, 23, 50))
        s = engine.enter(s, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 9))
        s = engine.enter(s, insta, Excuses.JUST_FIVE, 5, 5, false, at(8, 12))
        s = engine.enter(s, insta, Excuses.BORED, 5, 5, false, at(8, 13))
        assertEquals(3, engine.entriesToday(s, at(8, 20)))
        assertEquals(2, engine.excuseCountToday(s, Excuses.JUST_FIVE.key, at(8, 20)))
        assertEquals(1, engine.excuseCountToday(s, Excuses.BORED.key, at(8, 20)))
        assertEquals(0, engine.entriesToday(s, at(9, 8)))
    }

    @Test fun walkingAwayEarnsTrust() {
        val s = engine.walkAway(start, tiktok, Excuses.BORED, at(8, 21))
        assertEquals(64, s.trust)
        assertEquals(EventType.WALKED_AWAY, s.events.last().type)
        assertEquals(1, engine.walkAwaysToday(s, at(8, 22)))
    }

    @Test fun walkAwayRewardsAreCappedPerDay() {
        var s = start
        repeat(7) { i -> s = engine.walkAway(s, tiktok, null, at(8, 10, i)) }
        assertEquals(60 + 5 * 4, s.trust)
        assertEquals(0, s.events.last().trustDelta)
        s = engine.walkAway(s, tiktok, null, at(9, 10))
        assertEquals(60 + 6 * 4, s.trust)
    }

    @Test fun expiryWhileOutsideKeepsThePromise() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        val outcome = engine.onExpiry(s, tiktok, stillInside = false, now = at(8, 21, 5))
        s = outcome.state
        assertEquals(ExpiryOutcome.Kind.KEPT, outcome.kind)
        assertEquals(63, s.trust)
        assertNull(s.passes[tiktok])
    }

    @Test fun expiryWhileInsideAsksToLeave() {
        val s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertEquals(ExpiryOutcome.Kind.TIMES_UP, outcome.kind)
        assertEquals(60, outcome.state.trust)
        assertTrue(outcome.state.passes.getValue(tiktok).timesUpShown)
    }

    @Test fun leavingWithinGraceEarnsALittle() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        s = engine.onExpiry(s, tiktok, true, at(8, 21, 5)).state
        s = engine.leaveAfterTimesUp(s, tiktok, at(8, 21, 5) + 30_000)
        assertEquals(61, s.trust)
        assertEquals(EventType.LEFT_IN_GRACE, s.events.last().type)
        assertNull(s.passes[tiktok])
    }

    @Test fun stayingPastGraceBreaksThePromise() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        s = engine.onExpiry(s, tiktok, true, at(8, 21, 5)).state
        assertNull(engine.checkBroken(s, tiktok, at(8, 21, 5) + 59_000))
        s = assertNotNull(engine.checkBroken(s, tiktok, at(8, 21, 5) + 61_000))
        assertEquals(52, s.trust)
        assertEquals(EventType.PROMISE_BROKEN, s.events.last().type)
        assertNull(s.passes[tiktok])
    }

    @Test fun extendingCostsTrustAndAddsTwoMinutes() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        s = engine.onExpiry(s, tiktok, true, at(8, 21, 5)).state
        s = engine.extend(s, tiktok, at(8, 21, 6))
        val pass = s.passes.getValue(tiktok)
        assertEquals(at(8, 21, 8), pass.expiresAt)
        assertTrue(pass.extended)
        assertFalse(pass.timesUpShown)
        assertEquals(57, s.trust)
    }

    @Test fun shiftStartGivesAQuietWindowWithoutPenalty() {
        val s = engine.quietWindow(start, tiktok, at(8, 21))
        assertEquals(60, s.trust)
        assertTrue(s.events.isEmpty())
        assertTrue(engine.hasValidPass(s, tiktok, at(8, 21, 4)))
        // Still inside when it runs out: now it's a normal back-door entry.
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertEquals(ExpiryOutcome.Kind.BACK_DOOR_AGAIN, outcome.kind)
        assertEquals(55, outcome.state.trust)
        assertFalse(outcome.state.events.last().again)
        // Left in time: nothing happens.
        val left = engine.onExpiry(s, tiktok, stillInside = false, now = at(8, 21, 5))
        assertEquals(ExpiryOutcome.Kind.QUIET, left.kind)
        assertTrue(left.state.passes.isEmpty())
    }

    @Test fun stayingAfterABackDoorIsMarkedAsAgain() {
        val s = engine.backDoor(start, tiktok, at(8, 21))
        assertFalse(s.events.last().again)
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertTrue(outcome.state.events.last().again)
    }

    @Test fun backDoorCostsTrustAndGivesAQuietWindow() {
        var s = engine.backDoor(start, tiktok, at(8, 21))
        assertEquals(55, s.trust)
        assertTrue(s.passes.getValue(tiktok).backDoor)
        assertTrue(engine.hasValidPass(s, tiktok, at(8, 21, 4)))
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertEquals(ExpiryOutcome.Kind.BACK_DOOR_AGAIN, outcome.kind)
        s = outcome.state
        assertEquals(50, s.trust)
        assertTrue(engine.hasValidPass(s, tiktok, at(8, 21, 9)))
        val left = engine.onExpiry(s, tiktok, stillInside = false, now = at(8, 21, 10))
        assertEquals(ExpiryOutcome.Kind.QUIET, left.kind)
        assertEquals(50, left.state.trust)
    }

    @Test fun prunesOldEvents() {
        var s = engine.enter(start, tiktok, Excuses.BORED, 5, 5, false, at(1, 9))
        s = s.copy(events = s.events.map { it.copy(at = it.at - 40L * 24 * 3600 * 1000) })
        s = engine.walkAway(s, tiktok, null, at(8, 9))
        assertEquals(1, s.events.size)
    }
}
