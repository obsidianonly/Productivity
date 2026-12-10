package com.velvetrope.core

import java.time.DayOfWeek
import java.time.Instant
import java.time.ZoneId
import java.time.ZonedDateTime

enum class DayPart(val phrase: String) {
    MORNING("in the morning"),
    AFTERNOON("in the afternoon"),
    EVENING("in the evening"),
    LATE_NIGHT("late at night");

    companion object {
        fun of(hour: Int): DayPart = when (hour) {
            in 5..11 -> MORNING
            in 12..16 -> AFTERNOON
            in 17..21 -> EVENING
            else -> LATE_NIGHT
        }
    }
}

/** Something the bouncer noticed about the last four weeks at the door. */
sealed interface Insight {
    /** The excuse used most, and the part of the day it comes out. [count] is every use. */
    data class TopExcuseTime(val excuse: String, val part: DayPart, val count: Int) : Insight

    /** The hour of the day with the most knocks. */
    data class PeakHour(val hour: Int, val knocks: Int) : Insight

    /** The app walked away from most often. */
    data class WalkAwayChampion(val app: String, val count: Int) : Insight

    /** The day of the week with the most knocks. */
    data class BusiestDay(val day: DayOfWeek, val knocks: Int) : Insight
}

object Insights {
    const val WINDOW_DAYS = 28
    const val MIN_EXCUSE_USES = 3
    const val MIN_KNOCKS_FOR_HOUR = 6
    const val MIN_WALK_AWAYS = 2
    const val MIN_KNOCKS_FOR_DAY = 10
    const val MIN_DATES_FOR_DAY = 5
    private const val MIN_PEAK = 3

    /** What there is enough history to say, in a fixed order: excuse, hour, walk-aways, day. */
    fun of(events: List<DoorEvent>, zone: ZoneId, now: Long): List<Insight> {
        val from = now - WINDOW_DAYS * 24L * 60 * 60_000
        val recent = events.filter { it.at in from..now }
        fun local(e: DoorEvent): ZonedDateTime = Instant.ofEpochMilli(e.at).atZone(zone)
        val knocks = recent.filter {
            it.type == EventType.ENTERED || it.type == EventType.WALKED_AWAY || (it.type == EventType.BACK_DOOR && !it.again)
        }
        val out = mutableListOf<Insight>()

        recent.filter { it.type == EventType.ENTERED && it.excuseKey != null }
            .groupBy { it.excuseKey }
            .values
            .maxWithOrNull(compareBy({ it.size }, { group -> group.maxOf { it.at } }))
            ?.takeIf { it.size >= MIN_EXCUSE_USES }
            ?.let { uses ->
                val part = uses.groupingBy { DayPart.of(local(it).hour) }.eachCount().maxWith(compareBy({ it.value }, { it.key.ordinal })).key
                val label = uses.maxBy { it.at }.excuseLabel ?: return@let
                out += Insight.TopExcuseTime(label, part, uses.size)
            }

        if (knocks.size >= MIN_KNOCKS_FOR_HOUR) {
            knocks.groupingBy { local(it).hour }.eachCount()
                .maxWith(compareBy({ it.value }, { it.key }))
                .takeIf { it.value >= MIN_PEAK }
                ?.let { out += Insight.PeakHour(it.key, it.value) }
        }

        recent.filter { it.type == EventType.WALKED_AWAY }
            .groupingBy { it.app }.eachCount()
            .maxWithOrNull(compareBy({ it.value }, { it.key }))
            ?.takeIf { it.value >= MIN_WALK_AWAYS }
            ?.let { out += Insight.WalkAwayChampion(it.key, it.value) }

        val dates = knocks.map { local(it).toLocalDate() }.distinct().size
        if (knocks.size >= MIN_KNOCKS_FOR_DAY && dates >= MIN_DATES_FOR_DAY) {
            knocks.groupingBy { local(it).dayOfWeek }.eachCount()
                .maxWith(compareBy({ it.value }, { it.key.value }))
                .takeIf { it.value >= MIN_PEAK }
                ?.let { out += Insight.BusiestDay(it.key, it.value) }
        }
        return out
    }
}
