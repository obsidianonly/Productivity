package com.velvetrope.app.guard

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.velvetrope.app.MainActivity
import com.velvetrope.app.R
import com.velvetrope.app.data.Duty
import com.velvetrope.app.data.clockFormatter
import com.velvetrope.app.gate.GateActivity
import com.velvetrope.core.DoorState
import com.velvetrope.core.LineBook
import com.velvetrope.core.LineVars
import com.velvetrope.core.Lockdown
import com.velvetrope.core.Situation
import com.velvetrope.core.Trust
import com.velvetrope.core.TrustEvent
import java.time.LocalDateTime
import kotlin.random.Random

object Notifier {
    private const val GUARD_CHANNEL = "guard"
    private const val ALERTS_CHANNEL = "alerts"
    const val GUARD_ID = 7
    private const val UNSTAFFED_ID = 8

    private const val BRASS = 0xFFE9B872.toInt()

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        manager.createNotificationChannel(
            NotificationChannel(GUARD_CHANNEL, context.getString(R.string.guard_channel), NotificationManager.IMPORTANCE_MIN).apply {
                description = "Keeps the bouncer on duty. You can hide this one."
                setShowBadge(false)
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(ALERTS_CHANNEL, context.getString(R.string.alerts_channel), NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Time's up and broken promises."
            },
        )
    }

    fun guard(context: Context, state: DoorState): Notification {
        val now = LocalDateTime.now()
        val duty = Duty.of(state.schedule, now)
        val lockedUntil = state.lockdownUntil?.takeIf { Lockdown.isOn(state, System.currentTimeMillis()) }
        val title = when {
            lockedUntil != null -> "Lockdown: ${state.persona.displayName} is holding the door"
            duty.onDuty -> "${state.persona.displayName} is on the door"
            else -> "${state.persona.displayName} is off duty"
        }
        val text = if (lockedUntil != null) {
            val ends = java.time.Instant.ofEpochMilli(lockedUntil).atZone(java.time.ZoneId.systemDefault()).toLocalTime()
            "Every guest-list app shut until ${context.clockFormatter()(ends)}"
        } else {
            "${duty.headline(now, context.clockFormatter())} · ${state.guestList.size} apps · ${state.tier.label}"
        }
        return NotificationCompat.Builder(context, GUARD_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_door)
            .setColor(BRASS)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(openApp(context))
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
    }

    /** A message from the bouncer about [app]. Tapping it opens the door for that app. */
    fun alert(context: Context, state: DoorState, app: String, appLabel: String, situation: Situation, minutes: Int = 0) {
        val line = LineBook.pick(state.persona, situation, LineVars(app = appLabel, minutes = minutes, tier = state.tier.label), Random.Default).text
        val title = when (situation) {
            Situation.TIMES_UP -> "Time's up on $appLabel"
            Situation.BACK_DOOR -> "Snuck into $appLabel? ${Trust.signed(TrustEvent.BACK_DOOR.delta)} trust"
            Situation.BACK_DOOR_AGAIN -> "Still in $appLabel without a ticket. ${Trust.signed(TrustEvent.BACK_DOOR.delta)}"
            Situation.PROMISE_BROKEN -> "Promise broken on $appLabel. ${Trust.signed(TrustEvent.PROMISE_BROKEN.delta)} trust"
            else -> appLabel
        }
        val tap = if (situation == Situation.PROMISE_BROKEN) openApp(context) else openDoor(context, app)
        val notification = NotificationCompat.Builder(context, ALERTS_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_door)
            .setColor(BRASS)
            .setContentTitle(title)
            .setContentText("${state.persona.displayName}: $line")
            .setStyle(NotificationCompat.BigTextStyle().bigText("${state.persona.displayName}: “$line”"))
            .setContentIntent(tap)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .build()
        post(context, app.hashCode(), notification)
    }

    /** The bouncer can't step in front of apps: "Display over other apps" is off. Tapping opens the app. */
    fun unstaffed(context: Context, state: DoorState) {
        val notification = NotificationCompat.Builder(context, ALERTS_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_door)
            .setColor(BRASS)
            .setContentTitle("The door is unstaffed")
            .setContentText("${state.persona.displayName} needs “Display over other apps” to step in. Tap to fix.")
            .setContentIntent(openApp(context))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .build()
        post(context, UNSTAFFED_ID, notification)
    }

    fun clear(context: Context, app: String) {
        NotificationManagerCompat.from(context).cancel(app.hashCode())
    }

    @SuppressLint("MissingPermission")
    private fun post(context: Context, id: Int, notification: Notification) {
        if (!Permissions.canNotify(context)) return
        runCatching { NotificationManagerCompat.from(context).notify(id, notification) }
    }

    private fun openApp(context: Context): PendingIntent = PendingIntent.getActivity(
        context, 0,
        Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun openDoor(context: Context, app: String): PendingIntent = PendingIntent.getActivity(
        context, app.hashCode(),
        GateActivity.doorIntent(context, app),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
}
