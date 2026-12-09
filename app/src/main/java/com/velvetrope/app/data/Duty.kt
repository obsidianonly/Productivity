package com.velvetrope.app.data

import android.content.Context
import android.text.format.DateFormat
import com.velvetrope.core.Schedule
import java.time.Duration
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale

/** Whether the bouncer is working right now, and when that changes. */
data class Duty(val onDuty: Boolean, val alwaysOn: Boolean, val change: LocalDateTime?) {

    /** "On duty 24/7", "On duty · until 23:00", "Off duty · back at 21:00", "Off duty · back Mon 09:00". */
    fun headline(now: LocalDateTime, clock: (LocalTime) -> String = { clock24(it) }): String = when {
        alwaysOn -> "On duty 24/7"
        else -> (if (onDuty) "On duty · " else "Off duty · ") + detail(now, clock).replaceFirstChar { it.lowercase() }
    }

    /** The part after "on duty": "Until 23:00", "Back at 21:00", "Around the clock". */
    fun detail(now: LocalDateTime, clock: (LocalTime) -> String = { clock24(it) }): String = when {
        alwaysOn -> "Around the clock, every day"
        onDuty && change == null -> "All week"
        onDuty -> "Until ${moment(change!!, now, clock, at = false)}"
        change == null -> "No shifts set"
        else -> "Back ${moment(change, now, clock, at = true)}"
    }

    companion object {
        fun of(schedule: Schedule, now: LocalDateTime): Duty =
            Duty(schedule.isOnDuty(now), schedule.alwaysOn, schedule.nextChange(now))

        fun clock24(t: LocalTime): String = "%02d:%02d".format(t.hour, t.minute)

        private fun moment(change: LocalDateTime, now: LocalDateTime, clock: (LocalTime) -> String, at: Boolean): String {
            val time = if (change.toLocalTime() == LocalTime.MIDNIGHT) "midnight" else clock(change.toLocalTime())
            if (Duration.between(now, change).toHours() < 20) return if (at) "at $time" else time
            val day = change.dayOfWeek.getDisplayName(TextStyle.SHORT, Locale.ENGLISH)
            return "$day $time"
        }
    }
}

/** Times written the way the phone is set up: 21:00 or 9:00 PM. */
fun Context.clockFormatter(): (LocalTime) -> String {
    val pattern = if (DateFormat.is24HourFormat(this)) "HH:mm" else "h:mm a"
    val f = DateTimeFormatter.ofPattern(pattern, Locale.ENGLISH)
    return { f.format(it) }
}
