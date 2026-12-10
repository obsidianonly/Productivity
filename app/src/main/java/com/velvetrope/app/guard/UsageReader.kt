package com.velvetrope.app.guard

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import com.velvetrope.core.Session
import com.velvetrope.core.Sessions
import com.velvetrope.core.UsageEvent
import com.velvetrope.core.UsageKind

/**
 * Reads how long each app was on screen from Android's own usage log (the same permission the
 * door already uses). Nothing leaves the phone. Returns an empty list without usage access.
 */
class UsageReader(private val context: Context) {
    private val usage = context.getSystemService(UsageStatsManager::class.java)

    fun sessions(from: Long, to: Long): List<Session> {
        val manager = usage ?: return emptyList()
        val events = runCatching { manager.queryEvents(from, to) }.getOrNull() ?: return emptyList()
        val out = ArrayList<UsageEvent>()
        val e = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(e)
            val kind = when (e.eventType) {
                FOREGROUND -> UsageKind.FOREGROUND
                BACKGROUND -> UsageKind.BACKGROUND
                SCREEN_OFF, KEYGUARD_SHOWN, SHUTDOWN -> UsageKind.SCREEN_OFF
                else -> null
            } ?: continue
            out += UsageEvent(e.timeStamp, e.packageName ?: "", kind)
        }
        return Sessions.build(out, now = to, ignore = setOf(context.packageName))
    }

    private companion object {
        // UsageEvents.Event constants, spelled out so older SDK levels need no version checks.
        const val FOREGROUND = 1 // MOVE_TO_FOREGROUND / ACTIVITY_RESUMED
        const val BACKGROUND = 2 // MOVE_TO_BACKGROUND / ACTIVITY_PAUSED
        const val SCREEN_OFF = 16 // SCREEN_NON_INTERACTIVE
        const val KEYGUARD_SHOWN = 17
        const val SHUTDOWN = 26 // DEVICE_SHUTDOWN
    }
}
