@file:OptIn(ExperimentalSharedTransitionApi::class)

package com.velvetrope.app.ui.components

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier

/** The shared-transition layout around the app's screens, when there is one. */
val LocalSharedScope = compositionLocalOf<SharedTransitionScope?> { null }

/** The screen being shown or hidden by the screen change. */
val LocalScreenScope = compositionLocalOf<AnimatedVisibilityScope?> { null }

/** Keys for things that grow from one screen into the next. */
object Morphs {
    const val TIME_BACK = "time-back"
    const val WRAPPED = "wrapped"
}

/**
 * The element with the same [key] on the next screen grows out of this one (the Home card into
 * the full receipt, say). Outside a screen change, such as in previews, it does nothing.
 */
@Composable
fun Modifier.morph(key: String): Modifier {
    val shared = LocalSharedScope.current ?: return this
    val screen = LocalScreenScope.current ?: return this
    return with(shared) { this@morph.sharedBounds(rememberSharedContentState(key), screen) }
}
