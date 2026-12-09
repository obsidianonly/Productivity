package com.velvetrope.core

import java.time.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ScheduleTest {
    // 2026-12-07 is a Monday.
    private fun at(day: Int, hour: Int, minute: Int = 0) = LocalDateTime.of(2026, 12, day, hour, minute)
    private val weekdays = setOf(1, 2, 3, 4, 5)
    private val work = Schedule(alwaysOn = false, shifts = listOf(Shift(weekdays, 9 * 60, 17 * 60)))

    @Test fun alwaysOnIsAlwaysOnDuty() {
        val s = Schedule()
        assertTrue(s.isOnDuty(at(12, 3)))
        assertNull(s.nextChange(at(12, 3)))
    }

    @Test fun emptyScheduleIsNeverOnDuty() {
        val s = Schedule(alwaysOn = false)
        assertFalse(s.isOnDuty(at(8, 12)))
        assertNull(s.nextChange(at(8, 12)))
    }

    @Test fun sameDayShift() {
        assertTrue(work.isOnDuty(at(7, 9)))
        assertTrue(work.isOnDuty(at(7, 16, 59)))
        assertFalse(work.isOnDuty(at(7, 17)))
        assertFalse(work.isOnDuty(at(7, 8, 59)))
        assertFalse(work.isOnDuty(at(12, 10))) // Saturday
    }

    @Test fun overnightShiftBelongsToItsStartDay() {
        val friNight = Schedule(alwaysOn = false, shifts = listOf(Shift(setOf(5), 21 * 60, 60)))
        assertTrue(friNight.isOnDuty(at(11, 21)))
        assertTrue(friNight.isOnDuty(at(11, 23, 59)))
        assertTrue(friNight.isOnDuty(at(12, 0, 30))) // Saturday early hours
        assertFalse(friNight.isOnDuty(at(12, 1)))
        assertFalse(friNight.isOnDuty(at(13, 0, 30))) // Sunday early hours: Saturday has no shift
        assertFalse(friNight.isOnDuty(at(11, 0, 30))) // Friday early hours: Thursday has no shift
    }

    @Test fun midnightEndMeansUntilTheEndOfTheDay() {
        val evenings = Schedule(alwaysOn = false, shifts = listOf(ShiftPresets.EVENINGS))
        assertTrue(evenings.isOnDuty(at(9, 23, 59)))
        assertFalse(evenings.isOnDuty(at(10, 0)))
        assertEquals(at(10, 0), evenings.nextChange(at(9, 22)))
    }

    @Test fun equalStartAndEndMeansAllDay() {
        val weekends = Schedule(alwaysOn = false, shifts = listOf(ShiftPresets.WEEKENDS))
        assertTrue(weekends.isOnDuty(at(12, 0)))
        assertTrue(weekends.isOnDuty(at(13, 23, 59)))
        assertFalse(weekends.isOnDuty(at(14, 0)))
        assertEquals(at(12, 0), weekends.nextChange(at(9, 15)))
        assertEquals(at(14, 0), weekends.nextChange(at(12, 15)))
    }

    @Test fun nextChangeFindsTheFlip() {
        assertEquals(at(7, 17), work.nextChange(at(7, 10, 30)))
        assertEquals(at(8, 9), work.nextChange(at(7, 17)))
        assertEquals(at(14, 9), work.nextChange(at(11, 18))) // Friday evening → Monday
    }

    @Test fun touchingShiftsDoNotFlip() {
        val s = Schedule(alwaysOn = false, shifts = listOf(Shift(setOf(1), 9 * 60, 12 * 60), Shift(setOf(1), 12 * 60, 15 * 60)))
        assertEquals(at(7, 15), s.nextChange(at(7, 10)))
    }

    @Test fun everyDayAllDayNeverFlips() {
        val s = Schedule(alwaysOn = false, shifts = listOf(Shift((1..7).toSet(), 0, 0)))
        assertTrue(s.isOnDuty(at(9, 4)))
        assertNull(s.nextChange(at(9, 4)))
    }

    @Test fun oldSavedStateGetsTheDefaultSchedule() {
        val old = """{"onboarded":true,"persona":"NANA","trust":70}"""
        val state = DoorCodec.decode(old)!!
        assertEquals(Schedule(), state.schedule)
        assertTrue(state.excuseBook.isEmpty())
        assertFalse(state.bookSeeded)
        val custom = state.copy(schedule = work)
        assertEquals(custom, DoorCodec.decode(DoorCodec.encode(custom)))
    }
}
