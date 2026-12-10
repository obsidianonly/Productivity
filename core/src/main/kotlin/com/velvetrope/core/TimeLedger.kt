package com.velvetrope.core

import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters
import kotlin.math.roundToInt
import kotlin.math.roundToLong

/** Time handed back by one moment at the door, starting at [start]. */
data class Credit(val app: String, val start: Long, val millis: Long)

data class DayTally(val date: LocalDate, val usedMillis: Long, val savedMillis: Long)

data class AppLedger(
    val app: String,
    val usedToday: Long,
    val usedWeek: Long,
    val savedWeek: Long,
    val walkAways: Int,
    val typicalMinutes: Int,
)

/**
 * Time spent in guarded apps and time the bouncer handed back, for the week running Monday to Sunday.
 * Every saved figure is an estimate: a walk-away is worth one typical visit, leaving on time is worth
 * the rest of one, and overlapping credits count once, so more can never be saved than time passed.
 */
data class TimeLedger(
    /** Monday to Sunday of this week; days still to come are zero. */
    val week: List<DayTally>,
    val today: LocalDate,
    /** Guarded apps (plus any app with time saved this week), most used first. */
    val apps: List<AppLedger>,
    val usedWeek: Long,
    val savedWeek: Long,
    val usedToday: Long,
    val savedToday: Long,
    /** Average saved per day over the last 7 days, or since counting began if that's sooner. */
    val savedPerDay: Long,
    val goalMinutes: Int?,
) {
    val daysPerYear: Double get() = TimeText.daysPerYear(savedPerDay)
    val goalProgress: Float? get() = goalMinutes?.let { (savedWeek.toFloat() / (it * MINUTE)).coerceIn(0f, 1f) }
    val goalReached: Boolean get() = goalMinutes != null && savedWeek >= goalMinutes * MINUTE
    val hasData: Boolean get() = usedWeek > 0 || savedWeek > 0 || savedPerDay > 0

    companion object {
        const val MINUTE = 60_000L

        /** Walking away and going back in within this long doesn't count as walking away. */
        const val VOID_RETURN = 5 * MINUTE

        private val LEFT = setOf(EventType.PROMISE_KEPT, EventType.LEFT_IN_GRACE)

        fun typicalMinutes(state: DoorState, app: String): Int = state.visitBaseline[app] ?: Baseline.FALLBACK

        /** Every credit in [state]'s history, oldest first, with overlaps removed. */
        fun credits(state: DoorState, sessions: List<Session>): List<Credit> {
            val events = state.events
            val raw = events.mapNotNull { e ->
                val typical = typicalMinutes(state, e.app) * MINUTE
                when (e.type) {
                    EventType.WALKED_AWAY -> {
                        val back = events.any {
                            it.app == e.app && it.at > e.at && it.at - e.at <= VOID_RETURN &&
                                (it.type == EventType.ENTERED || (it.type == EventType.BACK_DOOR && !it.again))
                        }
                        if (back) null else Credit(e.app, e.at, typical)
                    }
                    in LEFT -> {
                        val entered = events.lastOrNull { it.type == EventType.ENTERED && it.app == e.app && it.at <= e.at }
                            ?: return@mapNotNull null
                        val elapsed = e.at - entered.at
                        val used = Sessions.usedBetween(sessions, e.app, entered.at, e.at)
                        val inside = if (used > 0) minOf(used, elapsed) else elapsed
                        (typical - inside).takeIf { it > 0 }?.let { Credit(e.app, e.at, it) }
                    }
                    else -> null
                }
            }.sortedBy { it.start }

            var coveredUntil = Long.MIN_VALUE
            val out = mutableListOf<Credit>()
            for (c in raw) {
                val end = c.start + c.millis
                val effective = end - maxOf(c.start, coveredUntil)
                if (effective > 0) out += c.copy(millis = effective)
                coveredUntil = maxOf(coveredUntil, end)
            }
            return out
        }

        /** Saved by credits that started in [from, to). */
        fun savedBetween(state: DoorState, sessions: List<Session>, from: Long, to: Long): Long =
            credits(state, sessions).filter { it.start in from until to }.sumOf { it.millis }

        /** Monday 00:00 of the week containing [now]. */
        fun weekStart(now: Long, zone: ZoneId): Long = startOf(monday(now, zone), zone)

        /** Identifies the week: the epoch day of its Monday. */
        fun weekKey(now: Long, zone: ZoneId): Long = monday(now, zone).toEpochDay()

        fun compute(state: DoorState, sessions: List<Session>, now: Long, zone: ZoneId): TimeLedger {
            val today = date(now, zone)
            val monday = monday(now, zone)
            val dates = (0L until 7L).map { monday.plusDays(it) }
            val guarded = sessions.filter { it.app in state.guestList }
            val credits = credits(state, sessions)

            fun used(list: List<Session>, from: Long, to: Long) = list.sumOf { Sessions.overlap(it, from, to) }
            fun saved(list: List<Credit>, from: Long, to: Long) = list.filter { it.start in from until to }.sumOf { it.millis }

            val week = dates.map { d ->
                val from = startOf(d, zone)
                val to = startOf(d.plusDays(1), zone)
                DayTally(d, used(guarded, from, to), saved(credits, from, to))
            }
            val weekFrom = startOf(monday, zone)
            val weekTo = startOf(monday.plusDays(7), zone)
            val todayFrom = startOf(today, zone)
            val todayTo = startOf(today.plusDays(1), zone)

            val savedApps = credits.filter { it.start in weekFrom until weekTo }.map { it.app }
            val apps = (state.guestList + savedApps).map { app ->
                val mine = guarded.filter { it.app == app }
                val myCredits = credits.filter { it.app == app }
                AppLedger(
                    app = app,
                    usedToday = used(mine, todayFrom, todayTo),
                    usedWeek = used(mine, weekFrom, weekTo),
                    savedWeek = saved(myCredits, weekFrom, weekTo),
                    walkAways = state.events.count { it.type == EventType.WALKED_AWAY && it.app == app && it.at in weekFrom until weekTo },
                    typicalMinutes = typicalMinutes(state, app),
                )
            }.sortedWith(compareByDescending<AppLedger> { it.usedWeek }.thenByDescending { it.savedWeek }.thenBy { it.app })

            val since = date(state.ledgerSince ?: state.events.firstOrNull()?.at ?: now, zone)
            val windowStart = maxOf(today.minusDays(6), since).let { if (it.isAfter(today)) today else it }
            val days = ChronoUnit.DAYS.between(windowStart, today) + 1
            val savedPerDay = saved(credits, startOf(windowStart, zone), Long.MAX_VALUE) / days

            val todayTally = week.firstOrNull { it.date == today }
            return TimeLedger(
                week = week,
                today = today,
                apps = apps,
                usedWeek = week.sumOf { it.usedMillis },
                savedWeek = week.sumOf { it.savedMillis },
                usedToday = todayTally?.usedMillis ?: 0,
                savedToday = todayTally?.savedMillis ?: 0,
                savedPerDay = savedPerDay,
                goalMinutes = state.weeklyGoalMinutes,
            )
        }

        private fun date(millis: Long, zone: ZoneId): LocalDate = Instant.ofEpochMilli(millis).atZone(zone).toLocalDate()
        private fun monday(now: Long, zone: ZoneId): LocalDate = date(now, zone).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
        private fun startOf(d: LocalDate, zone: ZoneId): Long = d.atStartOfDay(zone).toInstant().toEpochMilli()
    }
}

object WeeklyGoal {
    /** Goal choices, in minutes: 2, 4, 6 and 10 hours. */
    val OPTIONS = listOf(120, 240, 360, 600)

    /** The goal is met and this week's party hasn't happened yet. */
    fun shouldCelebrate(state: DoorState, ledger: TimeLedger, now: Long, zone: ZoneId): Boolean =
        ledger.goalReached && state.goalCelebratedWeek != TimeLedger.weekKey(now, zone)
}

object TimeText {
    private const val DAY = 24 * 60 * 60_000L
    private const val HOUR = 60 * 60_000L

    /** "0m", "45m", "2h", "2h 10m". */
    fun short(millis: Long): String {
        val minutes = (millis / 60_000).coerceAtLeast(0)
        val h = minutes / 60
        val m = minutes % 60
        return when {
            h == 0L -> "${m}m"
            m == 0L -> "${h}h"
            else -> "${h}h ${m}m"
        }
    }

    fun daysPerYear(dailyMillis: Long): Double = dailyMillis * 365.0 / DAY

    /** A daily amount kept up for a year: "36 days a year", or "18 hours a year" under a day. */
    fun perYear(dailyMillis: Long): String {
        val days = daysPerYear(dailyMillis)
        if (days >= 1.0) {
            val n = days.roundToInt()
            return if (n == 1) "1 day a year" else "$n days a year"
        }
        val hours = (dailyMillis * 365.0 / HOUR).roundToLong()
        return if (hours == 1L) "1 hour a year" else "$hours hours a year"
    }
}
