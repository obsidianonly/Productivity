package com.velvetrope.app.ui.tab

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.components.SpeechBubble
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Persona
import com.velvetrope.core.TimeText
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

/** Once a week, when the time-back goal is met: confetti, the bouncer, and his line. */
@Composable
fun GoalParty(persona: Persona, savedWeek: Long, goalMinutes: Int, line: String, animate: Boolean, onDone: () -> Unit) {
    val burst = remember { Animatable(if (animate) 0f else 1f) }
    LaunchedEffect(Unit) { if (animate) burst.animateTo(1f, tween(1400)) }
    val pieces = remember {
        val r = Random(7)
        List(46) { Triple(r.nextFloat() * 360f, 0.35f + r.nextFloat() * 0.65f, r.nextInt(3)) }
    }
    Box(
        Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.94f))
            .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) {},
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val center = Offset(size.width / 2f, size.height * 0.34f)
            val reach = size.width * 0.62f * burst.value
            pieces.forEach { (angle, dist, kind) ->
                val a = Math.toRadians(angle.toDouble())
                val p = Offset(center.x + (cos(a) * reach * dist).toFloat(), center.y + (sin(a) * reach * dist).toFloat() + size.height * 0.18f * burst.value * burst.value * dist)
                val color = when (kind) {
                    0 -> TabInk.Saved
                    1 -> Velvet.BrassLight
                    else -> Velvet.NeonPink
                }
                drawCircle(color.copy(alpha = 1f - 0.4f * burst.value), radius = 3.dp.toPx() + kind * 1.dp.toPx(), center = p)
            }
        }
        Column(
            Modifier.fillMaxWidth().systemBarsPadding().padding(horizontal = 26.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            PersonaPortrait(persona, 128.dp, Modifier.graphicsLayer { val s = 0.8f + 0.2f * burst.value; scaleX = s; scaleY = s })
            Spacer(Modifier.height(10.dp))
            NeonSign("GOAL MET", color = TabInk.Saved, fontSize = 54.sp, flicker = false, modifier = Modifier.fillMaxWidth())
            Text(
                "≈ ${TimeText.short(savedWeek)} back this week. Your goal was ${TimeText.short(goalMinutes * 60_000L)}.",
                style = MaterialTheme.typography.bodyLarge,
                color = Velvet.Text,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(16.dp))
            SpeechBubble(line, Modifier.fillMaxWidth(), typewriter = animate, tailCentered = true, textAlign = TextAlign.Center)
            Spacer(Modifier.height(22.dp))
            PrimaryButton("Keep it coming", onClick = onDone, modifier = Modifier.fillMaxWidth())
        }
    }
}
