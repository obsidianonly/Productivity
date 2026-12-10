package com.velvetrope.core

import java.time.Instant
import java.time.ZoneId

/** What Android's usage log says happened, reduced to the three things the ledger needs. */
enum class UsageKind { FOREGROUND, BACKGROUND, SCREEN_OFF }

data class UsageEvent(val at: Long, val app: String, val kind: UsageKind)

/** One stretch of time with [app] on screen. */
data class Session(val app: String, val start: Long, val end: Long) {
    val millis: Long get() = end - start
}

object Sessions {
    /** Leaving an app for less than this and coming back is still the same visit. */
    const val MERGE_GAP = 30_000L

    /** Shorter than this is a glance, not a visit. */
    const val MIN_VISIT = 30_000L

    /**
     * Turns usage events into on-screen sessions up to [now]. Apps in [ignore] (the Bouncer itself)
     * still break a visit in two, so the gate in the middle of a visit is never merged over, but
     * their own sessions are left out.
     */
    fun build(events: List<UsageEvent>, now: Long, ignore: Set<String> = emptySet()): List<Session> {
        val raw = mutableListOf<Session>()
        var openApp: String? = null
        var openAt = 0L
        fun close(at: Long) {
            val app = openApp ?: return
            if (at > openAt) raw += Session(app, openAt, at)
            openApp = null
        }
        for (e in events.filter { it.at <= now }.sortedBy { it.at }) {
            when (e.kind) {
                UsageKind.FOREGROUND -> if (openApp != e.app) {
                    close(e.at)
                    openApp = e.app
                    openAt = e.at
                }
                UsageKind.BACKGROUND -> if (openApp == e.app) close(e.at)
                UsageKind.SCREEN_OFF -> close(e.at)
            }
        }
        close(now)

        val merged = mutableListOf<Session>()
        for (s in raw) {
            val last = merged.lastOrNull()
            if (last != null && last.app == s.app && s.start - last.end < MERGE_GAP) {
                merged[merged.lastIndex] = last.copy(end = maxOf(last.end, s.end))
            } else {
                merged += s
            }
        }
        return merged.filter { it.app !in ignore }
    }

    /** Time [app] was on screen between [from] and [to]. */
    fun usedBetween(sessions: List<Session>, app: String, from: Long, to: Long): Long =
        sessions.filter { it.app == app }.sumOf { overlap(it, from, to) }

    /** Time each app was on screen between [from] and [to]; apps with none are left out. */
    fun usedByApp(sessions: List<Session>, from: Long, to: Long): Map<String, Long> =
        sessions.groupBy { it.app }
            .mapValues { (_, list) -> list.sumOf { overlap(it, from, to) } }
            .filterValues { it > 0 }

    fun overlap(s: Session, from: Long, to: Long): Long = (minOf(s.end, to) - maxOf(s.start, from)).coerceAtLeast(0)
}

/** How long one visit to an app usually lasted before the Bouncer: the yardstick for time saved. */
object Baseline {
    const val FALLBACK = 10
    const val MIN = 2
    const val MAX = 45

    /** The median real visit in whole minutes (the lower middle for an even count, to lean low), clamped. */
    fun typicalMinutes(sessions: List<Session>, app: String): Int {
        val visits = sessions.filter { it.app == app && it.millis >= Sessions.MIN_VISIT }.map { it.millis }.sorted()
        if (visits.isEmpty()) return FALLBACK
        val median = visits[(visits.size - 1) / 2]
        return Math.round(median / 60_000.0).toInt().coerceIn(MIN, MAX)
    }
}

/** A week of real usage for the first-run "your last 7 days" page. */
data class UsageSummary(
    /** Guarded apps with any use, most used first. */
    val perApp: List<Pair<String, Long>>,
    val total: Long,
    /** Days the phone has any usage on record, 1..7. */
    val days: Int,
) {
    val perDay: Long get() = total / days
    val hasData: Boolean get() = total > 0

    companion object {
        fun of(sessions: List<Session>, apps: Set<String>, zone: ZoneId): UsageSummary {
            val days = sessions.map { Instant.ofEpochMilli(it.start).atZone(zone).toLocalDate() }.distinct().size.coerceIn(1, 7)
            val perApp = sessions.filter { it.app in apps }
                .groupBy { it.app }
                .map { (app, list) -> app to list.sumOf { it.millis } }
                .filter { it.second > 0 }
                .sortedByDescending { it.second }
            return UsageSummary(perApp, perApp.sumOf { it.second }, days)
        }
    }
}
