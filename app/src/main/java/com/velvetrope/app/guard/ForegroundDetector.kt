package com.velvetrope.app.guard

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

/**
 * Works out which app is on screen from usage events. No Accessibility service is involved,
 * which is what keeps banking apps happy.
 */
class ForegroundDetector(context: Context) {
    private val usage = context.getSystemService(UsageStatsManager::class.java)
    private var lastQuery = 0L
    private var lastAt = 0L

    /** The package that most recently came to the foreground, or null if unknown. */
    var current: String? = null
        private set

    fun poll(now: Long): String? {
        val manager = usage ?: return current
        val begin = if (lastQuery == 0L) now - FIRST_WINDOW else lastQuery - OVERLAP
        val events = runCatching { manager.queryEvents(begin, now) }.getOrNull() ?: return current
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            @Suppress("DEPRECATION")
            val resumed = event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND
            if (resumed && event.timeStamp <= now && event.timeStamp >= lastAt) {
                lastAt = event.timeStamp
                current = event.packageName
            }
        }
        lastQuery = now
        return current
    }

    private companion object {
        const val FIRST_WINDOW = 6L * 60 * 60 * 1000
        const val OVERLAP = 2_000L
    }
}
