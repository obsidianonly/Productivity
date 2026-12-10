package com.velvetrope.core

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class TimeLedgerTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private val tiktok = "com.zhiliaoapp.musically"
    private val insta = "com.instagram.android"
    private val min = 60_000L

    /** December 2026: the 6th is a Sunday, the 7th a Monday, the 9th a Wednesday. */
    private fun at(day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    private fun walked(t: Long, app: String = tiktok) = DoorEvent(t, EventType.WALKED_AWAY, app)
    private fun entered(t: Long, minutes: Int = 5, app: String = tiktok) = DoorEvent(t, EventType.ENTERED, app, minutes = minutes)
    private fun left(t: Long, type: EventType = EventType.PROMISE_KEPT, app: String = tiktok) = DoorEvent(t, type, app)

    private val base = DoorState(guestList = setOf(tiktok, insta), visitBaseline = mapOf(tiktok to 12))

    private fun credits(vararg events: DoorEvent, sessions: List<Session> = emptyList(), state: DoorState = base) =
        TimeLedger.credits(state.copy(events = events.toList()), sessions)

    @Test fun walkingAwaySavesATypicalVisit() {
        val t = at(9, 20)
        assertEquals(listOf(Credit(tiktok, t, 12 * min)), credits(walked(t)))
        assertEquals(listOf(Credit(insta, t, Baseline.FALLBACK * min)), credits(walked(t, insta)))
    }

    @Test fun comingStraightBackDoesNotCount() {
        val t = at(9, 20)
        assertEquals(emptyList(), credits(walked(t), entered(t + 4 * min)))
        assertEquals(emptyList(), credits(walked(t), DoorEvent(t + 2 * min, EventType.BACK_DOOR, tiktok)))
        assertEquals(12 * min, credits(walked(t), entered(t + 6 * min)).sumOf { it.millis })
        // Another app doesn't void it.
        assertEquals(12 * min, credits(walked(t), entered(t + 2 * min, app = insta)).sumOf { it.millis })
    }

    @Test fun leavingOnTimeSavesTheRestOfAVisit() {
        val t = at(9, 20)
        val used = listOf(Session(tiktok, t, t + 3 * min))
        assertEquals(listOf(Credit(tiktok, t + 5 * min, 9 * min)), credits(entered(t), left(t + 5 * min), sessions = used))
        assertEquals(listOf(Credit(tiktok, t + 5 * min, 9 * min)), credits(entered(t), left(t + 5 * min, EventType.LEFT_IN_GRACE), sessions = used))
        // No usage on record: count the whole time since going in.
        assertEquals(listOf(Credit(tiktok, t + 5 * min, 7 * min)), credits(entered(t), left(t + 5 * min)))
        // Never negative.
        assertEquals(emptyList(), credits(entered(t, 20), left(t + 20 * min)))
        assertEquals(emptyList(), credits(entered(t), DoorEvent(t + 7 * min, EventType.PROMISE_BROKEN, tiktok)))
    }

    @Test fun overlappingCreditsCountOnce() {
        val t = at(9, 20)
        val c = credits(walked(t), walked(t + 5 * min, insta))
        assertEquals(listOf(Credit(tiktok, t, 12 * min), Credit(insta, t + 5 * min, 3 * min)), c)
        // Inside an earlier credit entirely: nothing more.
        assertEquals(listOf(Credit(tiktok, t, 12 * min)), credits(walked(t), walked(t + min, insta)))
    }

    private val week: DoorState = base.copy(
        ledgerSince = at(7, 9),
        events = listOf(walked(at(6, 22)), walked(at(7, 10)), walked(at(9, 21, 30))),
    )
    private val sessions = listOf(
        Session(tiktok, at(6, 23), at(7, 1)),
        Session(tiktok, at(8, 20), at(8, 20, 30)),
        Session(insta, at(9, 21), at(9, 21, 20)),
        Session("com.android.chrome", at(9, 10), at(9, 12)),
    )
    private val now = at(9, 22)

    @Test fun theWeekRunsMondayToSunday() {
        val l = TimeLedger.compute(week, sessions, now, zone)
        assertEquals((7..13).map { LocalDate.of(2026, 12, it) }, l.week.map { it.date })
        assertEquals(LocalDate.of(2026, 12, 9), l.today)
        assertEquals(listOf(60L, 30, 20, 0, 0, 0, 0).map { it * min }, l.week.map { it.usedMillis })
        assertEquals(listOf(12L, 0, 12, 0, 0, 0, 0).map { it * min }, l.week.map { it.savedMillis })
        assertEquals(110 * min, l.usedWeek)
        assertEquals(24 * min, l.savedWeek)
        assertEquals(20 * min, l.usedToday)
        assertEquals(12 * min, l.savedToday)
        assertTrue(l.hasData)
    }

    @Test fun perAppLines() {
        val l = TimeLedger.compute(week, sessions, now, zone)
        assertEquals(
            listOf(
                AppLedger(tiktok, usedToday = 0, usedWeek = 90 * min, savedWeek = 24 * min, walkAways = 2, typicalMinutes = 12),
                AppLedger(insta, usedToday = 20 * min, usedWeek = 20 * min, savedWeek = 0, walkAways = 0, typicalMinutes = 10),
            ),
            l.apps,
        )
    }

    @Test fun projectionAveragesTheDaysSinceTheLedgerStarted() {
        val l = TimeLedger.compute(week, sessions, now, zone)
        assertEquals(8 * min, l.savedPerDay) // 24 min over Mon, Tue, Wed
        assertEquals(8.0 * 365 / 1440, l.daysPerYear, 1e-9)
        // Without a start date, the first event starts it: Sunday's walk-away is in.
        assertEquals(9 * min, TimeLedger.compute(week.copy(ledgerSince = null), sessions, now, zone).savedPerDay)
        // Never more than the last 7 days.
        val old = week.copy(ledgerSince = at(1, 9))
        assertEquals((36 * min) / 7, TimeLedger.compute(old, sessions, now, zone).savedPerDay)
    }

    @Test fun savedBetweenUsesTheCreditStart() {
        assertEquals(24 * min, TimeLedger.savedBetween(week, sessions, at(7, 0), now))
        assertEquals(36 * min, TimeLedger.savedBetween(week, sessions, now - 7 * 24 * 60 * min, now))
    }

    @Test fun weeklyGoal() {
        val missed = TimeLedger.compute(week.copy(weeklyGoalMinutes = 120), sessions, now, zone)
        assertEquals(0.2f, missed.goalProgress!!, 1e-6f)
        assertFalse(missed.goalReached)
        assertFalse(WeeklyGoal.shouldCelebrate(week, missed, now, zone))

        val met = week.copy(weeklyGoalMinutes = 20)
        val l = TimeLedger.compute(met, sessions, now, zone)
        assertEquals(1f, l.goalProgress)
        assertTrue(l.goalReached)
        assertTrue(WeeklyGoal.shouldCelebrate(met, l, now, zone))
        val key = TimeLedger.weekKey(now, zone)
        assertEquals(LocalDate.of(2026, 12, 7).toEpochDay(), key)
        assertFalse(WeeklyGoal.shouldCelebrate(met.copy(goalCelebratedWeek = key), l, now, zone))
        assertTrue(WeeklyGoal.shouldCelebrate(met.copy(goalCelebratedWeek = key - 7), l, now, zone))

        assertNull(TimeLedger.compute(week, sessions, now, zone).goalProgress)
        assertEquals(at(7, 0), TimeLedger.weekStart(now, zone))
    }

    @Test fun anEmptyLedger() {
        val l = TimeLedger.compute(DoorState(guestList = setOf(tiktok)), emptyList(), now, zone)
        assertFalse(l.hasData)
        assertEquals(0, l.savedPerDay)
        assertEquals(listOf(AppLedger(tiktok, 0, 0, 0, 0, Baseline.FALLBACK)), l.apps)
    }

    @Test fun timeText() {
        assertEquals("0m", TimeText.short(0))
        assertEquals("0m", TimeText.short(59_000))
        assertEquals("45m", TimeText.short(45 * min))
        assertEquals("2h", TimeText.short(120 * min))
        assertEquals("2h 10m", TimeText.short(130 * min))
        assertEquals("36 days a year", TimeText.perYear(141 * min))
        assertEquals("1 day a year", TimeText.perYear(4 * min))
        assertEquals("18 hours a year", TimeText.perYear(3 * min))
        assertEquals("1 hour a year", TimeText.perYear(10_000))
        assertEquals("0 hours a year", TimeText.perYear(0))
    }

    @Test fun oldSavesStillLoad() {
        val s = DoorCodec.decode("""{"onboarded":true,"trust":70}""")!!
        assertEquals(emptyMap(), s.visitBaseline)
        assertNull(s.ledgerSince)
        assertNull(s.weeklyGoalMinutes)
        assertNull(s.goalCelebratedWeek)
        val round = DoorCodec.decode(DoorCodec.encode(week.copy(weeklyGoalMinutes = 240, goalCelebratedWeek = 5)))
        assertEquals(week.copy(weeklyGoalMinutes = 240, goalCelebratedWeek = 5), round)
    }
}
