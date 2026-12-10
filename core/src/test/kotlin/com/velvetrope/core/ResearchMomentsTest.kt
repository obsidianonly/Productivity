package com.velvetrope.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class ResearchMomentsTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private fun at(day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    @Test fun dueWhenNeverSeen() {
        val s = DoorState()
        FactMoment.entries.forEach { assertTrue(ResearchMoments.due(s, it, at(10, 9), zone)) }
    }

    @Test fun notDueAgainTheSameLocalDay() {
        val s = ResearchMoments.seen(DoorState(), FactMoment.GATE_WAIT, at(10, 0, 5), zone)
        assertFalse(ResearchMoments.due(s, FactMoment.GATE_WAIT, at(10, 23, 59), zone))
    }

    @Test fun dueAgainTheNextDay() {
        val s = ResearchMoments.seen(DoorState(), FactMoment.GATE_WAIT, at(10, 23, 50), zone)
        assertTrue(ResearchMoments.due(s, FactMoment.GATE_WAIT, at(11, 0, 1), zone))
    }

    @Test fun momentsAreCountedSeparately() {
        val s = ResearchMoments.seen(DoorState(), FactMoment.GATE_WAIT, at(10, 9), zone)
        assertTrue(ResearchMoments.due(s, FactMoment.GATE_WALK, at(10, 10), zone))
    }

    @Test fun codecKeepsSeenDays() {
        val s = ResearchMoments.seen(DoorState(), FactMoment.GATE_WALK, at(10, 9), zone)
        val back = DoorCodec.decode(DoorCodec.encode(s))!!
        assertEquals(s.factDays, back.factDays)
        assertFalse(ResearchMoments.due(back, FactMoment.GATE_WALK, at(10, 12), zone))
    }
}
