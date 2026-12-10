package com.velvetrope.app.guard

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.velvetrope.app.ui.nav.Tab
import com.velvetrope.app.MainActivity
import com.velvetrope.app.R
import com.velvetrope.app.data.Duty
import com.velvetrope.app.data.clockFormatter
import com.velvetrope.app.velvet
import com.velvetrope.core.DoorState
import com.velvetrope.core.Lockdown
import com.velvetrope.core.TimeLedger
import com.velvetrope.core.TimeText
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/** What the home-screen widget says. */
data class WidgetText(val title: String, val saved: String, val caption: String, val tier: String, val status: String) {
    companion object {
        fun of(state: DoorState, ledger: TimeLedger?, now: Long, zone: ZoneId, clock: (LocalTime) -> String): WidgetText {
            val local = LocalDateTime.ofInstant(Instant.ofEpochMilli(now), zone)
            val lockedUntil = state.lockdownUntil?.takeIf { Lockdown.isOn(state, now) }
            val status = if (lockedUntil != null) {
                "Locked down until " + clock(Instant.ofEpochMilli(lockedUntil).atZone(zone).toLocalTime())
            } else {
                Duty.of(state.schedule, local).headline(local, clock)
            }
            val goal = ledger?.goalMinutes
            val caption = when {
                ledger == null || !ledger.hasData -> "Walk away once and the tab starts counting"
                goal != null && ledger.goalReached -> "back this week · goal met"
                goal != null -> "back this week · goal ${TimeText.short(goal * 60_000L)}"
                else -> "back this week"
            }
            return WidgetText(
                title = "TIME BACK",
                saved = "≈ " + TimeText.short(ledger?.savedWeek ?: 0L),
                caption = caption,
                tier = "${state.tier.label.uppercase()} · ${state.trust}",
                status = status,
            )
        }
    }
}

/**
 * "≈ 3h back this week" and your card, on the home screen. Plain RemoteViews, so no extra library.
 * Updated by the system every half hour and by the guard whenever something at the door changes.
 */
class BouncerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            try {
                runCatching { manager.updateAppWidget(ids, views(context)) }
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        private const val WEEK_MILLIS = 7L * 24 * 60 * 60 * 1000
        private const val HOUR_MILLIS = 60L * 60 * 1000

        /** Redraws every Bouncer widget. Reads the usage log, so call it off the main thread. */
        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = manager.getAppWidgetIds(ComponentName(context, BouncerWidget::class.java))
            if (ids.isEmpty()) return
            runCatching { manager.updateAppWidget(ids, views(context)) }
        }

        private fun views(context: Context): RemoteViews {
            val state = context.velvet.door.value
            val now = System.currentTimeMillis()
            val zone = ZoneId.systemDefault()
            val ledger = if (!state.onboarded || !Permissions.hasUsageAccess(context)) null else runCatching {
                val from = minOf(TimeLedger.weekStart(now, zone), now - WEEK_MILLIS) - HOUR_MILLIS
                TimeLedger.compute(state, context.velvet.usage.sessions(from, now), now, zone)
            }.getOrNull()
            val text = WidgetText.of(state, ledger, now, zone, context.clockFormatter())
            val open = PendingIntent.getActivity(
                context, 0,
                Intent(context, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    .putExtra(MainActivity.EXTRA_TAB, Tab.TAB.name),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            )
            return RemoteViews(context.packageName, R.layout.widget_bouncer).apply {
                setTextViewText(R.id.widget_title, text.title)
                setTextViewText(R.id.widget_saved, text.saved)
                setTextViewText(R.id.widget_caption, text.caption)
                setTextViewText(R.id.widget_tier, text.tier)
                setTextViewText(R.id.widget_status, text.status)
                setOnClickPendingIntent(R.id.widget_root, open)
            }
        }
    }
}
