package com.velvetrope.app.ui

import android.content.Context
import androidx.compose.runtime.Immutable
import com.velvetrope.app.guard.Permissions
import com.velvetrope.core.DoorMode

enum class PermissionKind { USAGE, OVERLAY, NOTIFICATIONS, BATTERY }

@Immutable
data class PermissionStatus(
    val usage: Boolean = false,
    val overlay: Boolean = false,
    val notifications: Boolean = false,
    val battery: Boolean = false,
) {
    /** Can the bouncer actually do its job in [mode]? */
    fun doorReady(mode: DoorMode): Boolean = usage && (mode == DoorMode.BANK_SAFE || overlay)

    companion object {
        fun check(context: Context) = PermissionStatus(
            usage = Permissions.hasUsageAccess(context),
            overlay = Permissions.canOverlay(context),
            notifications = Permissions.canNotify(context),
            battery = Permissions.ignoresBatteryLimits(context),
        )
    }
}
