package com.velvetrope.core

import kotlin.math.roundToInt
import kotlin.random.Random

/** One guarded app's week at the door. A knock is any visit: let in, walked away, or snuck in. */
data class DoorTally(
    val app: String,
    val knocks: Int,
    val entered: Int,
    val walkedAway: Int,
    val backDoors: Int,
    val minutes: Int,
)

/** Numbers for the weekly "Excuse Wrapped" poster: the seven days before [to]. */
data class WeeklyWrap(
    val from: Long,
    val to: Long,
    val visits: Int,
    val walkAways: Int,
    val promisesKept: Int,
    val promisesBroken: Int,
    /** null when no promise came due this week. */
    val keptPercent: Int?,
    val minutesGranted: Int,
    val pushes: Int,
    val backDoors: Int,
    val topExcuse: String?,
    val topExcuseCount: Int,
    /** Package name of the app knocked on most. */
    val busiestApp: String?,
    /** Every visit to the door this week. */
    val knocks: Int,
    /** Per-app tallies, most knocks first. */
    val doors: List<DoorTally>,
    val trust: Int,
    val tier: Tier,
    val mood: Situation,
    val verdict: String,
) {
    companion object {
        private const val WEEK = 7L * 24 * 60 * 60 * 1000

        fun compute(state: DoorState, now: Long, persona: Persona): WeeklyWrap {
            val from = now - WEEK
            val week = state.events.filter { it.at in from..now }
            val entered = week.filter { it.type == EventType.ENTERED }
            val walkAways = week.count { it.type == EventType.WALKED_AWAY }
            val kept = week.count { it.type == EventType.PROMISE_KEPT || it.type == EventType.LEFT_IN_GRACE }
            val broken = week.count { it.type == EventType.PROMISE_BROKEN }
            val sneaks = week.filter { it.type == EventType.BACK_DOOR && !it.again }
            val backDoors = sneaks.size
            val keptPercent = if (kept + broken == 0) null else (kept * 100.0 / (kept + broken)).roundToInt()

            val excuseGroups = entered.filter { it.excuseKey != null }.groupBy { it.excuseKey }
            val top = excuseGroups.values.maxWithOrNull(compareBy({ it.size }, { group -> group.maxOf { it.at } }))
            val walked = week.filter { it.type == EventType.WALKED_AWAY }
            val doors = (entered + walked + sneaks)
                .groupBy { it.app }
                .map { (app, knocks) ->
                    DoorTally(
                        app = app,
                        knocks = knocks.size,
                        entered = knocks.count { it.type == EventType.ENTERED },
                        walkedAway = knocks.count { it.type == EventType.WALKED_AWAY },
                        backDoors = knocks.count { it.type == EventType.BACK_DOOR },
                        minutes = knocks.sumOf { if (it.type == EventType.ENTERED) it.minutes ?: 0 else 0 },
                    )
                }
                .sortedWith(compareByDescending<DoorTally> { it.knocks }.thenByDescending { it.entered }.thenBy { it.app })

            val mood = when {
                broken >= 3 || backDoors >= 3 || (keptPercent != null && keptPercent < 50) -> Situation.WRAP_BAD
                walkAways >= 1 && (keptPercent == null || keptPercent >= 80) -> Situation.WRAP_GOOD
                else -> Situation.WRAP_MEH
            }
            val verdict = LineBook.pick(persona, mood, LineVars(tier = state.tier.label), Random(now / WEEK)).text

            return WeeklyWrap(
                from = from,
                to = now,
                visits = entered.size,
                walkAways = walkAways,
                promisesKept = kept,
                promisesBroken = broken,
                keptPercent = keptPercent,
                minutesGranted = entered.sumOf { it.minutes ?: 0 },
                pushes = entered.count { it.pushed },
                backDoors = backDoors,
                topExcuse = top?.maxByOrNull { it.at }?.excuseLabel,
                topExcuseCount = top?.size ?: 0,
                busiestApp = doors.firstOrNull()?.app,
                knocks = doors.sumOf { it.knocks },
                doors = doors,
                trust = state.trust,
                tier = state.tier,
                mood = mood,
                verdict = verdict,
            )
        }
    }
}
