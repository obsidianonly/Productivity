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
        assertEquals(57, s.trust)
        assertEquals(-3, s.events.last().trustDelta)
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
        assertEquals(63, s.trust)
        assertEquals(EventType.WALKED_AWAY, s.events.last().type)
        assertEquals(1, engine.walkAwaysToday(s, at(8, 22)))
    }

    @Test fun goodMovesEarnAtMostFiveADay() {
        var s = start
        assertEquals(3, engine.walkAwayReward(s, at(8, 10)))
        s = engine.walkAway(s, tiktok, null, at(8, 10))
        assertEquals(2, engine.walkAwayReward(s, at(8, 11)))
        s = engine.walkAway(s, tiktok, null, at(8, 11))
        assertEquals(65, s.trust)
        assertEquals(2, s.events.last().trustDelta)
        assertEquals(0, engine.walkAwayReward(s, at(8, 12)))
        s = engine.walkAway(s, tiktok, null, at(8, 12))
        assertEquals(65, s.trust)
        assertEquals(0, s.events.last().trustDelta)
        // A new day, a new allowance.
        assertEquals(3, engine.walkAwayReward(s, at(9, 10)))
        s = engine.walkAway(s, tiktok, null, at(9, 10))
        assertEquals(68, s.trust)
    }

    @Test fun theDailyCapCountsKeptPromisesToo() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 9))
        s = engine.onExpiry(s, tiktok, stillInside = false, now = at(8, 9, 5)).state
        assertEquals(61, s.trust)
        assertEquals(4, engine.gainLeftToday(s, at(8, 10)))
        s = engine.walkAway(s, tiktok, null, at(8, 10))
        s = engine.walkAway(s, tiktok, null, at(8, 11))
        assertEquals(65, s.trust)
        assertEquals(0, engine.gainLeftToday(s, at(8, 12)))
    }

    @Test fun lossesAreNeverCapped() {
        var s = start
        repeat(3) { i -> s = engine.walkAway(s, tiktok, null, at(8, 10, i)) }
        s = engine.enter(s, tiktok, Excuses.BORED, 5, 5, false, at(8, 11))
        s = engine.onExpiry(s, tiktok, true, at(8, 11, 5)).state
        s = assertNotNull(engine.checkBroken(s, tiktok, at(8, 11, 7)))
        assertEquals(55, s.trust)
    }

    @Test fun theFifthVisitOfTheDayCostsTrust() {
        var s = start
        repeat(4) { i -> s = engine.enter(s, tiktok, Excuses.BORED, 5, 5, false, at(8, 9 + i)) }
        assertEquals(60, s.trust)
        assertFalse(s.events.last().busy)
        assertTrue(engine.nextVisitIsBusy(s, at(8, 14)))
        s = engine.enter(s, tiktok, Excuses.BORED, 5, 5, false, at(8, 14))
        assertEquals(58, s.trust)
        assertTrue(s.events.last().busy)
        assertEquals(-2, s.events.last().trustDelta)
        s = engine.enter(s, tiktok, Excuses.BORED, 20, 20, true, at(8, 15))
        assertEquals(53, s.trust)
        assertFalse(engine.nextVisitIsBusy(s, at(9, 9)))
    }

    @Test fun expiryWhileOutsideKeepsThePromise() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        val outcome = engine.onExpiry(s, tiktok, stillInside = false, now = at(8, 21, 5))
        s = outcome.state
        assertEquals(ExpiryOutcome.Kind.KEPT, outcome.kind)
        assertEquals(61, s.trust)
        assertNull(s.passes[tiktok])
    }

    @Test fun expiryWhileInsideAsksToLeave() {
        val s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertEquals(ExpiryOutcome.Kind.TIMES_UP, outcome.kind)
        assertEquals(60, outcome.state.trust)
        assertTrue(outcome.state.passes.getValue(tiktok).timesUpShown)
    }

    @Test fun leavingWithinGraceCostsNothing() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        s = engine.onExpiry(s, tiktok, true, at(8, 21, 5)).state
        s = engine.leaveAfterTimesUp(s, tiktok, at(8, 21, 5) + 30_000)
        assertEquals(60, s.trust)
        assertEquals(EventType.LEFT_IN_GRACE, s.events.last().type)
        assertNull(s.passes[tiktok])
    }

    @Test fun stayingPastGraceBreaksThePromise() {
        var s = engine.enter(start, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(8, 21))
        s = engine.onExpiry(s, tiktok, true, at(8, 21, 5)).state
        assertNull(engine.checkBroken(s, tiktok, at(8, 21, 5) + 59_000))
        s = assertNotNull(engine.checkBroken(s, tiktok, at(8, 21, 5) + 61_000))
        assertEquals(50, s.trust)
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
        assertEquals(56, s.trust)
    }

    @Test fun stayingAfterABackDoorIsMarkedAsAgain() {
        val s = engine.backDoor(start, tiktok, at(8, 21))
        assertFalse(s.events.last().again)
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertTrue(outcome.state.events.last().again)
    }

    @Test fun backDoorCostsTrustAndGivesAQuietWindow() {
        var s = engine.backDoor(start, tiktok, at(8, 21))
        assertEquals(54, s.trust)
        assertTrue(s.passes.getValue(tiktok).backDoor)
        assertTrue(engine.hasValidPass(s, tiktok, at(8, 21, 4)))
        val outcome = engine.onExpiry(s, tiktok, stillInside = true, now = at(8, 21, 5))
        assertEquals(ExpiryOutcome.Kind.BACK_DOOR_AGAIN, outcome.kind)
        s = outcome.state
        assertEquals(48, s.trust)
        assertTrue(engine.hasValidPass(s, tiktok, at(8, 21, 9)))
        val left = engine.onExpiry(s, tiktok, stillInside = false, now = at(8, 21, 10))
        assertEquals(ExpiryOutcome.Kind.QUIET, left.kind)
        assertEquals(48, left.state.trust)
    }

    @Test fun prunesOldEvents() {
        var s = engine.enter(start, tiktok, Excuses.BORED, 5, 5, false, at(1, 9))
        s = s.copy(events = s.events.map { it.copy(at = it.at - 40L * 24 * 3600 * 1000) })
        s = engine.walkAway(s, tiktok, null, at(8, 9))
        assertEquals(1, s.events.size)
    }
}
