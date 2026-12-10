package com.velvetrope.core

import java.time.Instant
import java.time.ZoneId

/** Moments at the door where a research finding may show, at most once a local day each. */
enum class FactMoment(val key: String) {
    /** Waiting behind the rope. */
    GATE_WAIT("wait"),

    /** Just walked away. */
    GATE_WALK("walk"),
}

object ResearchMoments {
    private fun day(now: Long, zone: ZoneId): Long = Instant.ofEpochMilli(now).atZone(zone).toLocalDate().toEpochDay()

    /** True when [moment] hasn't shown a finding yet today. */
    fun due(state: DoorState, moment: FactMoment, now: Long, zone: ZoneId): Boolean =
        state.factDays[moment.key] != day(now, zone)

    /** Marks [moment] as shown today. */
    fun seen(state: DoorState, moment: FactMoment, now: Long, zone: ZoneId): DoorState =
        state.copy(factDays = state.factDays + (moment.key to day(now, zone)))
}
