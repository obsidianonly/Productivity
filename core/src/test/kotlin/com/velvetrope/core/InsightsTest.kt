package com.velvetrope.core

import java.time.DayOfWeek
import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class InsightsTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private val tiktok = "com.zhiliaoapp.musically"
    private val insta = "com.instagram.android"

    /** December 2026: the 4th, 11th, 18th and 25th are Fridays. */
    private fun at(day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    private val now = at(26, 12)
    private fun bored(t: Long) = DoorEvent(t, EventType.ENTERED, tiktok, "bored", "I'm bored", minutes = 5)
    private fun work(t: Long) = DoorEvent(t, EventType.ENTERED, insta, "work", "Work thing", minutes = 5)
    private fun walked(t: Long, app: String = tiktok) = DoorEvent(t, EventType.WALKED_AWAY, app)
    private fun insights(vararg e: DoorEvent) = Insights.of(e.toList().sortedBy { it.at }, zone, now)

    @Test fun nothingToSayWithoutHistory() = assertEquals(emptyList(), Insights.of(emptyList(), zone, now))

    @Test fun favouriteExcuseAndWhenItComesOut() {
        val found = insights(bored(at(20, 23)), bored(at(21, 23, 30)), bored(at(22, 1)), bored(at(22, 14)), work(at(22, 10)))
        assertTrue(Insight.TopExcuseTime("I'm bored", DayPart.LATE_NIGHT, 4) in found)
        assertTrue(insights(bored(at(20, 23)), bored(at(21, 23))).none { it is Insight.TopExcuseTime })
    }

    @Test fun weakestHour() {
        val six = arrayOf(walked(at(20, 22)), walked(at(21, 22, 15)), bored(at(22, 22, 40)), walked(at(23, 22, 5)), work(at(20, 15)), work(at(21, 15)))
        assertTrue(Insight.PeakHour(22, 4) in insights(*six))
        assertTrue(insights(*six.drop(1).toTypedArray()).none { it is Insight.PeakHour })
    }

    @Test fun walkAwayChampion() {
        val found = insights(walked(at(20, 9)), walked(at(21, 9)), walked(at(22, 9)), walked(at(20, 10), insta), walked(at(21, 10), insta))
        assertTrue(Insight.WalkAwayChampion(tiktok, 3) in found)
        assertTrue(insights(walked(at(20, 9))).none { it is Insight.WalkAwayChampion })
    }

    @Test fun busiestDay() {
        val knocks = arrayOf(
            bored(at(4, 20)), bored(at(11, 20)), walked(at(18, 21)), walked(at(25, 21)), // four Fridays
            work(at(7, 10)), work(at(8, 10)), walked(at(14, 9)), walked(at(15, 9)), bored(at(21, 13)), bored(at(23, 13)),
        )
        assertTrue(Insight.BusiestDay(DayOfWeek.FRIDAY, 4) in insights(*knocks))
        assertTrue(insights(*knocks.drop(1).toTypedArray()).none { it is Insight.BusiestDay })
    }

    @Test fun onlyTheLastFourWeeksAndOnlyRealKnocks() {
        val old = at(26, 12) - 29L * 24 * 60 * 60_000
        assertEquals(emptyList(), insights(walked(old), walked(old + 1), walked(old + 2)))
        val again = (1..6).map { DoorEvent(at(20, 22, it), EventType.BACK_DOOR, tiktok, again = true) }.toTypedArray()
        assertEquals(emptyList(), insights(*again))
    }

    @Test fun insightsComeInAFixedOrder() {
        val e = arrayOf(bored(at(20, 23)), bored(at(21, 23)), bored(at(22, 23)), walked(at(23, 23)), walked(at(24, 23)), walked(at(24, 23, 30)))
        val kinds = insights(*e).map { it::class.simpleName }
        assertEquals(listOf("TopExcuseTime", "PeakHour", "WalkAwayChampion"), kinds)
    }

    @Test fun dayParts() {
        assertEquals(DayPart.LATE_NIGHT, DayPart.of(4))
        assertEquals(DayPart.MORNING, DayPart.of(5))
        assertEquals(DayPart.AFTERNOON, DayPart.of(12))
        assertEquals(DayPart.EVENING, DayPart.of(17))
        assertEquals(DayPart.LATE_NIGHT, DayPart.of(22))
    }
}
