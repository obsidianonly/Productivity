package com.velvetrope.core

import kotlin.math.roundToInt
import kotlin.random.Random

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
    /** Package name of the most-visited guarded app. */
    val busiestApp: String?,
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
            val backDoors = week.count { it.type == EventType.BACK_DOOR }
            val keptPercent = if (kept + broken == 0) null else (kept * 100.0 / (kept + broken)).roundToInt()

            val excuseGroups = entered.filter { it.excuseKey != null }.groupBy { it.excuseKey }
            val top = excuseGroups.values.maxWithOrNull(compareBy({ it.size }, { group -> group.maxOf { it.at } }))
            val busiest = entered.groupBy { it.app }.maxByOrNull { it.value.size }?.key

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
                busiestApp = busiest,
                trust = state.trust,
                tier = state.tier,
                mood = mood,
                verdict = verdict,
            )
        }
    }
}
