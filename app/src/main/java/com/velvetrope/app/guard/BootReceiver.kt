package com.velvetrope.app.guard

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Puts the bouncer back on the door after a restart or an app update. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> GuardService.start(context)
        }
    }
}
