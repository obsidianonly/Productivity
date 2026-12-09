package com.velvetrope.core

import kotlinx.serialization.Serializable
import java.time.LocalDate
import java.time.LocalDateTime

/**
 * One of the bouncer's shifts. [days] are ISO day numbers (1 = Monday … 7 = Sunday);
 * [start] and [end] are minutes after midnight.
 *
 * - start < end: that day, from start to end.
 * - start > end: overnight. It belongs to the day it starts on (Fri 21:00–01:00 covers Saturday's first hour).
 * - start == end: all day.
 */
@Serializable
data class Shift(val days: Set<Int>, val start: Int, val end: Int) {
    val allDay: Boolean get() = start == end
    val overnight: Boolean get() = start > end

    fun covers(at: LocalDateTime): Boolean {
        val day = at.dayOfWeek.value
        val minute = at.hour * 60 + at.minute
        return when {
            allDay -> day in days
            overnight -> (day in days && minute >= start) || (previous(day) in days && minute < end)
            else -> day in days && minute >= start && minute < end
        }
    }

    private fun previous(day: Int) = if (day == 1) 7 else day - 1
}

/** When the bouncer is working. One schedule for every guarded app. */
@Serializable
data class Schedule(val alwaysOn: Boolean = true, val shifts: List<Shift> = emptyList()) {

    fun isOnDuty(at: LocalDateTime): Boolean = alwaysOn || shifts.any { it.covers(at) }

    /** The next moment [isOnDuty] gives a different answer, or null if it won't in the next [LOOKAHEAD_DAYS] days. */
    fun nextChange(at: LocalDateTime): LocalDateTime? {
        if (alwaysOn || shifts.isEmpty()) return null
        val now = isOnDuty(at)
        val today = at.toLocalDate()
        return (0..LOOKAHEAD_DAYS.toLong())
            .flatMap { offset -> boundaries(today.plusDays(offset)) }
            .filter { it.isAfter(at) }
            .sorted()
            .firstOrNull { isOnDuty(it) != now }
    }

    private fun boundaries(date: LocalDate): List<LocalDateTime> =
        listOf(date.atStartOfDay()) + shifts.flatMap { listOf(date.atTime(it.start / 60, it.start % 60), date.atTime(it.end / 60, it.end % 60)) }

    companion object {
        const val MAX_SHIFTS = 4
        const val LOOKAHEAD_DAYS = 8
    }
}

/** Ready-made shifts for the "Door hours" screen. */
object ShiftPresets {
    private val everyDay = (1..7).toSet()
    val WORK_HOURS = Shift(setOf(1, 2, 3, 4, 5), 9 * 60, 17 * 60)
    val EVENINGS = Shift(everyDay, 20 * 60, 0)
    val LATE_NIGHT = Shift(everyDay, 23 * 60, 7 * 60)
    val WEEKENDS = Shift(setOf(6, 7), 0, 0)

    val all: List<Pair<String, Shift>> = listOf(
        "Work hours" to WORK_HOURS,
        "Evenings" to EVENINGS,
        "Late night" to LATE_NIGHT,
        "Weekends" to WEEKENDS,
    )
}
