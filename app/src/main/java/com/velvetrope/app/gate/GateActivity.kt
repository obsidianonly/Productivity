package com.velvetrope.app.gate

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.text.format.DateFormat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.lifecycleScope
import com.velvetrope.app.guard.Notifier
import com.velvetrope.app.ui.gate.GateScreen
import com.velvetrope.app.ui.theme.VelvetTheme
import com.velvetrope.app.velvet
import com.velvetrope.core.Lockdown
import java.time.LocalDateTime
import java.util.Date

/**
 * The door. Opened by the guard when a guarded app comes to the front,
 * or from a notification.
 */
class GateActivity : ComponentActivity(), GateModel.Nav {
    private var model by mutableStateOf<GateModel?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    model?.back() ?: goHome()
                }
            },
        )
        if (!bind(intent)) return
        setContent {
            VelvetTheme {
                model?.let { GateScreen(it.ui, it) }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        bind(intent)
    }

    /** Sets up a visit for the app in [intent]. Returns false if the activity is closing instead. */
    private fun bind(intent: Intent): Boolean {
        val app = intent.getStringExtra(EXTRA_APP)
        if (app.isNullOrBlank()) {
            finishAndRemoveTask()
            return false
        }
        val timesUp = intent.getBooleanExtra(EXTRA_TIMES_UP, false)
        val repo = velvet.door
        val pass = repo.value.passes[app]
        if (!timesUp && pass != null && !pass.backDoor && System.currentTimeMillis() < pass.expiresAt) {
            // Already holding a ticket: straight through.
            openApp(app)
            return false
        }
        val locked = Lockdown.isOn(repo.value, System.currentTimeMillis())
        if (!timesUp && !locked && !repo.value.schedule.isOnDuty(LocalDateTime.now())) {
            // Off duty: the rope is down, so the app just opens.
            openApp(app)
            return false
        }
        Notifier.clear(this, app)
        model?.dispose()
        model = GateModel(
            repo = repo,
            app = app,
            appLabel = velvet.catalog.label(app),
            appIcon = velvet.catalog.icon(app),
            timesUp = timesUp,
            scope = lifecycleScope,
            nav = this,
            formatTime = { DateFormat.getTimeFormat(this).format(Date(it)) },
        )
        return true
    }

    override fun onStart() {
        super.onStart()
        showing = true
    }

    override fun onStop() {
        super.onStop()
        showing = false
        // Leaving the door without an answer (home button, screen off) closes it; it'll be back next time.
        if (!isFinishing && !isChangingConfigurations) {
            model?.dispose()
            finishAndRemoveTask()
        }
    }

    override fun openApp(app: String) {
        val launch = velvet.catalog.launchIntent(app)?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (launch != null) runCatching { startActivity(launch) }
        finishAndRemoveTask()
        @Suppress("DEPRECATION")
        overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out)
    }

    override fun goHome() {
        runCatching {
            startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        finishAndRemoveTask()
    }

    companion object {
        const val ACTION_DOOR = "com.velvetrope.app.action.DOOR"
        const val EXTRA_APP = "com.velvetrope.app.extra.APP"
        const val EXTRA_TIMES_UP = "com.velvetrope.app.extra.TIMES_UP"

        /** True while the door is on screen, so the guard doesn't stack doors. */
        @Volatile
        var showing = false
            private set

        fun gateIntent(context: Context, app: String, timesUp: Boolean): Intent =
            Intent(context, GateActivity::class.java)
                .setAction(ACTION_DOOR)
                .putExtra(EXTRA_APP, app)
                .putExtra(EXTRA_TIMES_UP, timesUp)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS)

        fun doorIntent(context: Context, app: String): Intent = gateIntent(context, app, timesUp = false)
    }
}
