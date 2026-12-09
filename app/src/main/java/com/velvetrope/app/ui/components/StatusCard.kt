package com.velvetrope.app.ui.components

import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.cardBrush
import com.velvetrope.app.ui.theme.cardInk
import com.velvetrope.core.Perks
import com.velvetrope.core.Tier
import com.velvetrope.core.Trust
import kotlin.math.PI
import kotlin.math.sin

/**
 * Guest Status shown as a metal membership card. Tap it to turn it over and read what the card
 * gets you. Close to the tier below, it cracks and gives a nervous shake now and then.
 */
@Composable
fun StatusCard(
    trust: Int,
    modifier: Modifier = Modifier,
    memberName: String = "GUEST",
    animate: Boolean = true,
    initiallyFlipped: Boolean = false,
) {
    val tier = Tier.of(trust)
    val atRisk = Trust.atRisk(trust)
    var back by rememberSaveable { mutableStateOf(initiallyFlipped) }
    val flip: AnimationSpec<Float> = if (animate) tween(520, easing = FastOutSlowInEasing) else snap()
    val turn by animateFloatAsState(targetValue = if (back) 180f else 0f, animationSpec = flip, label = "flip")
    val showingBack = turn > 90f
    val shake = if (atRisk && animate && !back) riskShake() else 0f
    CardFrame(
        tier = tier,
        animate = animate,
        cracked = atRisk && !showingBack,
        modifier = modifier
            .graphicsLayer {
                // Each face turns from edge-on to flat, so neither is ever drawn mirrored.
                rotationY = if (showingBack) turn - 180f else turn
                cameraDistance = 14f * density
                translationX = shake * 5.dp.toPx()
                rotationZ = shake * 0.8f
            }
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                role = Role.Button,
                onClickLabel = if (back) "Show the front" else "Show the perks",
            ) { back = !back },
    ) {
        if (showingBack) CardBack(tier) else CardFront(tier, trust, memberName, atRisk)
    }
}

/** A card with just its tier on it, for the promotion and demotion moments. */
@Composable
fun TierCard(tier: Tier, modifier: Modifier = Modifier, animate: Boolean = false) {
    CardFrame(tier = tier, animate = animate, modifier = modifier) {
        val ink = tier.cardInk()
        Column(Modifier.fillMaxSize().padding(18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("BOUNCER", fontFamily = Anton, fontSize = 13.sp, letterSpacing = 3.sp, color = ink.copy(alpha = 0.8f), modifier = Modifier.weight(1f))
                Text("GUEST STATUS", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.7f))
            }
            Spacer(Modifier.weight(1f))
            Text(tier.label.uppercase(), fontFamily = Anton, fontSize = 36.sp, lineHeight = 38.sp, letterSpacing = 1.sp, color = ink)
            Spacer(Modifier.height(4.dp))
            Text("MEMBER", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.55f))
        }
    }
}

@Composable
private fun CardFrame(
    tier: Tier,
    animate: Boolean,
    modifier: Modifier = Modifier,
    cracked: Boolean = false,
    content: @Composable BoxScope.() -> Unit,
) {
    val shape = RoundedCornerShape(26.dp)
    Box(
        modifier
            .fillMaxWidth()
            .aspectRatio(1.72f)
            .shadow(28.dp, shape, ambientColor = Velvet.NeonPink, spotColor = Velvet.NeonPink)
            .clip(shape)
            .background(tier.cardBrush())
            .border(1.dp, Color.White.copy(alpha = 0.25f), shape),
    ) {
        CardSheen()
        if (tier == Tier.LEGEND) HoloShine(animate)
        content()
        if (cracked) Crack()
    }
}

/** Diagonal sheen stripes and a faint watermark circle. */
@Composable
private fun BoxScope.CardSheen() {
    Canvas(Modifier.matchParentSize()) {
        for (i in -2..6) {
            val x = size.width * (i * 0.18f)
            drawLine(
                Color.White.copy(alpha = 0.06f),
                Offset(x, size.height), Offset(x + size.height * 0.9f, 0f),
                strokeWidth = size.width * 0.05f,
            )
        }
        drawCircle(Color.White.copy(alpha = 0.07f), radius = size.height * 0.75f, center = Offset(size.width * 0.95f, size.height * 0.05f))
    }
}

/** Legend cards catch the light: a bright band sweeps across every few seconds. */
@Composable
private fun BoxScope.HoloShine(animate: Boolean) {
    val phase = if (animate) {
        val t by rememberInfiniteTransition(label = "holo").animateFloat(
            initialValue = -0.5f,
            targetValue = 1.8f,
            animationSpec = infiniteRepeatable(tween(4200, easing = LinearEasing)),
            label = "shine",
        )
        t
    } else {
        0.32f
    }
    Canvas(Modifier.matchParentSize()) {
        val x = size.width * phase
        val band = size.width * 0.22f
        drawRect(
            Brush.linearGradient(
                0f to Color.Transparent,
                0.5f to Color.White.copy(alpha = 0.42f),
                1f to Color.Transparent,
                start = Offset(x - band, 0f),
                end = Offset(x + band, size.height * 0.5f),
            ),
        )
    }
}

/** A hairline crack in the upper corner: the card is close to dropping a tier. */
@Composable
private fun BoxScope.Crack() {
    Canvas(Modifier.matchParentSize()) {
        val w = size.width
        val h = size.height
        fun path(vararg points: Pair<Float, Float>) = Path().apply {
            moveTo(w * points[0].first, h * points[0].second)
            points.drop(1).forEach { (x, y) -> lineTo(w * x, h * y) }
        }
        val lines = listOf(
            path(0.70f to 0f, 0.73f to 0.12f, 0.68f to 0.24f, 0.76f to 0.36f, 0.72f to 0.50f, 0.80f to 0.60f) to 2.2f,
            path(0.68f to 0.24f, 0.60f to 0.30f, 0.55f to 0.28f) to 1.3f,
            path(0.76f to 0.36f, 0.88f to 0.40f, 0.95f to 0.34f) to 1.3f,
            path(0.72f to 0.50f, 0.64f to 0.56f) to 1.1f,
        )
        lines.forEach { (p, width) ->
            val stroke = Stroke(width.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
            translate(1.dp.toPx(), 1.dp.toPx()) { drawPath(p, Color.Black.copy(alpha = 0.35f), style = stroke) }
            drawPath(p, Color.White.copy(alpha = 0.8f), style = stroke)
        }
    }
}

/** A short shake every few seconds, from -1 to 1. */
@Composable
private fun riskShake(): Float {
    val t by rememberInfiniteTransition(label = "risk").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(3400, easing = LinearEasing)),
        label = "shake",
    )
    if (t > SHAKE_PART) return 0f
    val q = t / SHAKE_PART
    return (sin(q * 6 * PI) * (1 - q)).toFloat()
}

private const val SHAKE_PART = 0.14f

private fun pts(n: Int) = if (n == 1) "1 PT" else "$n PTS"

@Composable
private fun CardFront(tier: Tier, trust: Int, memberName: String, atRisk: Boolean) {
    val ink = tier.cardInk()
    Column(Modifier.fillMaxSize().padding(22.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("BOUNCER", fontFamily = Anton, fontSize = 15.sp, letterSpacing = 3.sp, color = ink.copy(alpha = 0.8f), modifier = Modifier.weight(1f))
            Text("TAP FOR PERKS", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.7f))
        }
        Spacer(Modifier.weight(1f))
        Text(tier.label.uppercase(), fontFamily = Anton, fontSize = 44.sp, lineHeight = 46.sp, letterSpacing = 1.sp, color = ink)
        Spacer(Modifier.height(10.dp))
        GlowMeter(Tier.progress(trust), color = ink, track = ink.copy(alpha = 0.18f))
        Spacer(Modifier.height(8.dp))
        Row {
            Text("$trust / 100", style = MaterialTheme.typography.labelMedium, color = ink, modifier = Modifier.weight(1f))
            val next = tier.next
            Text(
                if (next != null) "${pts(next.minScore - trust)} TO ${next.label.uppercase()}" else "TOP OF THE LIST",
                style = MaterialTheme.typography.labelMedium,
                color = ink.copy(alpha = 0.75f),
            )
        }
        Spacer(Modifier.height(6.dp))
        val drop = Trust.pointsToDrop(trust)
        val below = tier.previous
        if (atRisk && drop != null && below != null) {
            Text(
                "AT RISK · LOSE ${pts(drop)} AND IT'S ${below.label.uppercase()}",
                style = MaterialTheme.typography.labelSmall,
                color = Color.White,
                fontWeight = FontWeight.Bold,
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(Velvet.Danger)
                    .padding(horizontal = 8.dp, vertical = 2.dp),
            )
        } else {
            Text("MEMBER · $memberName", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.55f))
        }
    }
}

@Composable
private fun CardBack(tier: Tier) {
    val ink = tier.cardInk()
    Column(Modifier.fillMaxSize()) {
        // The dark band where a magnetic stripe would be.
        Row(
            Modifier
                .padding(top = 18.dp)
                .fillMaxWidth()
                .height(34.dp)
                .background(Color.Black.copy(alpha = 0.55f))
                .padding(horizontal = 22.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("WHAT THIS CARD GETS YOU", style = MaterialTheme.typography.labelMedium, letterSpacing = 1.5.sp, color = Color.White.copy(alpha = 0.92f), modifier = Modifier.weight(1f))
            Text(tier.label.uppercase(), fontFamily = Anton, fontSize = 14.sp, letterSpacing = 1.sp, color = Velvet.BrassLight)
        }
        Column(
            Modifier.weight(1f).padding(horizontal = 22.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(5.dp),
        ) {
            Perks.of(tier).forEach { perk ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("✓", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = ink)
                    Spacer(Modifier.width(8.dp))
                    Text(perk, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = ink)
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(start = 22.dp, end = 22.dp, bottom = 16.dp)) {
            val next = tier.next
            Text(
                if (tier.previous != null) "LOSE IT BELOW ${tier.minScore}" else "CLIMB OUT AT ${next?.minScore ?: 0}",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = ink.copy(alpha = 0.8f),
                modifier = Modifier.weight(1f),
            )
            Text("EARN UP TO +${Trust.DAILY_GAIN_CAP} A DAY", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.7f))
        }
    }
}

/** Small pill with the tier's metal, for headers. */
@Composable
fun TierPill(tier: Tier, modifier: Modifier = Modifier) {
    Text(
        tier.label.uppercase(),
        fontFamily = Anton,
        fontSize = 13.sp,
        letterSpacing = 1.5.sp,
        color = tier.cardInk(),
        modifier = modifier
            .clip(RoundedCornerShape(50))
            .background(tier.cardBrush())
            .padding(horizontal = 12.dp, vertical = 5.dp),
    )
}
