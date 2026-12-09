package com.velvetrope.app.ui.home

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.GenericShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.components.SpeechBubble
import com.velvetrope.app.ui.components.TierCard
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.color
import com.velvetrope.core.Perks
import com.velvetrope.core.Persona
import com.velvetrope.core.TierChange
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * The moment the card changes. Promoted: the old card drops away and the new one rises into the
 * light. Demoted: the bouncer cuts the old card in two and hands over the new one.
 */
@Composable
fun TierCeremony(change: TierChange, persona: Persona, line: String, animate: Boolean, onDone: () -> Unit) {
    val progress = remember(change) { Animatable(if (animate) 0f else 1f) }
    LaunchedEffect(change) {
        if (animate) progress.animateTo(1f, tween(2600, easing = LinearEasing))
    }
    val p = progress.value
    val promoted = change.promoted
    val accent = if (promoted) Velvet.Mint else Velvet.Danger
    Box(
        Modifier
            .fillMaxSize()
            .background(Velvet.Night.copy(alpha = 0.97f))
            // Swallow taps so nothing behind the moment can be pressed.
            .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) {}
            .systemBarsPadding()
            .padding(horizontal = 24.dp, vertical = 16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                if (promoted) "YOUR NEW CARD" else "YOUR CARD WAS CUT",
                style = MaterialTheme.typography.labelLarge,
                color = Velvet.Brass,
                letterSpacing = 4.sp,
            )
            NeonSign(if (promoted) "PROMOTED" else "DEMOTED", color = accent, fontSize = 54.sp, flicker = false)
            Spacer(Modifier.height(12.dp))
            Box(Modifier.fillMaxWidth().height(230.dp), contentAlignment = Alignment.Center) {
                if (promoted) Promotion(change, p) else Demotion(change, p)
            }
            Spacer(Modifier.height(12.dp))
            Text(
                if (promoted) "NOW YOU GET" else "YOU LOST",
                style = MaterialTheme.typography.labelMedium,
                color = accent,
                letterSpacing = 2.sp,
            )
            Spacer(Modifier.height(4.dp))
            Perks.of(if (promoted) change.to else change.from).forEach { perk ->
                Text(
                    (if (promoted) "✓  " else "✕  ") + perk,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (promoted) Velvet.Text else Velvet.TextDim,
                    textDecoration = if (promoted) null else TextDecoration.LineThrough,
                    textAlign = TextAlign.Center,
                )
            }
            Spacer(Modifier.height(20.dp))
            Row(verticalAlignment = Alignment.Top) {
                PersonaPortrait(persona, 56.dp)
                Spacer(Modifier.width(12.dp))
                SpeechBubble(line, Modifier.weight(1f), typewriter = animate)
            }
            Spacer(Modifier.height(24.dp))
            PrimaryButton(if (promoted) "Keep it" else "I'll win it back", onClick = onDone, modifier = Modifier.fillMaxWidth())
        }
    }
}

private val CARD_WIDTH = 270.dp

@Composable
private fun BoxScope.Promotion(change: TierChange, p: Float) {
    val out = ease(phase(p, 0f, 0.35f))
    val rise = phase(p, 0.25f, 0.8f)
    val glow = change.to.color()
    Box(
        Modifier
            .size(320.dp)
            .graphicsLayer { alpha = ease(rise) }
            .background(Brush.radialGradient(listOf(glow.copy(alpha = 0.45f), Color.Transparent))),
    )
    TierCard(
        change.from,
        Modifier
            .width(CARD_WIDTH * 0.9f)
            .graphicsLayer {
                alpha = 1f - out
                translationY = out * 60.dp.toPx()
                scaleX = 1f - 0.12f * out
                scaleY = 1f - 0.12f * out
            },
    )
    TierCard(
        change.to,
        Modifier
            .width(CARD_WIDTH)
            .graphicsLayer {
                val s = 0.7f + 0.3f * easeOutBack(rise)
                alpha = ease(rise)
                translationY = (1f - ease(rise)) * 90.dp.toPx()
                scaleX = s
                scaleY = s
            },
        animate = p > 0.8f,
    )
    Sparkles(phase(p, 0.55f, 1f), glow)
}

/** Little stars bursting out from behind the new card. */
@Composable
private fun BoxScope.Sparkles(q: Float, color: Color) {
    if (q <= 0f || q >= 1f) return
    Canvas(Modifier.matchParentSize()) {
        val alpha = sin(PI * q).toFloat()
        val radius = 70.dp.toPx() + q * 120.dp.toPx()
        repeat(12) { i ->
            val angle = i * (2 * PI / 12) + 0.3
            val c = Offset(center.x + (cos(angle) * radius).toFloat(), center.y + (sin(angle) * radius * 0.7).toFloat())
            val r = (if (i % 2 == 0) 5 else 3).dp.toPx()
            drawCircle(color.copy(alpha = alpha), r, c)
            drawCircle(Color.White.copy(alpha = alpha * 0.8f), r * 0.45f, c)
        }
    }
}

@Composable
private fun BoxScope.Demotion(change: TierChange, p: Float) {
    val cut = phase(p, 0.08f, 0.42f)
    val split = ease(phase(p, 0.42f, 0.75f))
    val arrive = ease(phase(p, 0.62f, 1f))
    Box(Modifier.width(CARD_WIDTH).aspectRatio(1.72f)) {
        Piece(change, LeftPiece, split, direction = -1f)
        Piece(change, RightPiece, split, direction = 1f)
        // The cut line and the scissors travelling down it.
        if (split < 1f) {
            Canvas(Modifier.matchParentSize().graphicsLayer { alpha = 1f - split }) {
                val top = Offset(size.width * CUT_TOP, 0f)
                val end = Offset(lerp(size.width * CUT_TOP, size.width * CUT_BOTTOM, cut), size.height * cut)
                if (cut > 0f) {
                    drawLine(
                        Color.White.copy(alpha = 0.9f), top, end,
                        strokeWidth = 2.dp.toPx(),
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f)),
                    )
                }
            }
        }
        if (cut > 0f && cut < 1f) {
            Text(
                "✂",
                fontSize = 34.sp,
                color = Color.White,
                modifier = Modifier
                    .offset(x = CARD_WIDTH * lerp(CUT_TOP, CUT_BOTTOM, cut) - 17.dp, y = (CARD_WIDTH / 1.72f) * cut - 22.dp)
                    .graphicsLayer { rotationZ = 90f },
            )
        }
    }
    TierCard(
        change.to,
        Modifier
            .width(CARD_WIDTH)
            .graphicsLayer {
                alpha = arrive
                translationY = (1f - arrive) * 50.dp.toPx()
                scaleX = 0.92f + 0.08f * arrive
                scaleY = 0.92f + 0.08f * arrive
            },
    )
}

/** One half of the old card, sliding away from the cut. */
@Composable
private fun Piece(change: TierChange, shape: GenericShape, split: Float, direction: Float) {
    TierCard(
        change.from,
        Modifier.graphicsLayer {
            clip = true
            this.shape = shape
            translationX = direction * split * 56.dp.toPx()
            translationY = split * 30.dp.toPx()
            rotationZ = direction * split * 10f
            alpha = 1f - 0.55f * split
        },
    )
}

private const val CUT_TOP = 0.42f
private const val CUT_BOTTOM = 0.58f

private val LeftPiece = GenericShape { size, _ ->
    moveTo(0f, 0f)
    lineTo(size.width * CUT_TOP, 0f)
    lineTo(size.width * CUT_BOTTOM, size.height)
    lineTo(0f, size.height)
    close()
}

private val RightPiece = GenericShape { size, _ ->
    moveTo(size.width * CUT_TOP, 0f)
    lineTo(size.width, 0f)
    lineTo(size.width, size.height)
    lineTo(size.width * CUT_BOTTOM, size.height)
    close()
}

private fun phase(p: Float, from: Float, to: Float): Float = ((p - from) / (to - from)).coerceIn(0f, 1f)

private fun ease(x: Float): Float = FastOutSlowInEasing.transform(x)

private fun lerp(a: Float, b: Float, t: Float): Float = a + (b - a) * t

/** Overshoots a little past 1, then settles: the new card "pops". */
private fun easeOutBack(x: Float): Float {
    val c1 = 1.70158f
    val c3 = c1 + 1f
    val y = x - 1f
    return 1f + c3 * y * y * y + c1 * y * y
}
