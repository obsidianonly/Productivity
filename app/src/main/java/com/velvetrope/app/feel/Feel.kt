package com.velvetrope.app.feel

import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.platform.LocalView
import com.velvetrope.core.Cue

enum class Buzz { GOOD, BAD, TICK }

/**
 * Sounds and haptics for a screen, following the user's settings. Haptics go through the view,
 * so the phone's own "touch feedback" setting is respected too.
 */
class Feel(private val view: View?, private val sounds: Boolean, private val haptics: Boolean) {
    fun play(cue: Cue) {
        if (sounds && view != null) Speaker.play(view.context, cue)
    }

    fun buzz(kind: Buzz) {
        if (!haptics || view == null) return
        val constant = when (kind) {
            Buzz.GOOD -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
            Buzz.BAD -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS
            Buzz.TICK -> HapticFeedbackConstants.CLOCK_TICK
        }
        view.performHapticFeedback(constant)
    }

    fun both(cue: Cue, kind: Buzz) {
        play(cue)
        buzz(kind)
    }
}

/** [live] false (previews, screenshots, still frames) makes a Feel that does nothing. */
@Composable
fun rememberFeel(sounds: Boolean, haptics: Boolean, live: Boolean = true): Feel {
    val view = LocalView.current
    val preview = LocalInspectionMode.current
    return remember(view, sounds, haptics, live, preview) { Feel(view.takeIf { live && !preview }, sounds, haptics) }
}
