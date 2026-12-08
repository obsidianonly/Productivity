package com.velvetrope.app.ui.wrapped

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.components.SecondaryButton
import com.velvetrope.app.ui.components.SpeechBubble
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TierPill
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Persona
import com.velvetrope.core.WeeklyWrap
import kotlinx.coroutines.launch

@Composable
fun WrappedScreen(
    wrap: WeeklyWrap,
    persona: Persona,
    busiestLabel: String?,
    dateRange: String,
    onBack: () -> Unit,
    onShare: (ImageBitmap) -> Unit,
) {
    val layer = rememberGraphicsLayer()
    val scope = rememberCoroutineScope()
    SpotlightBackdrop(curtains = false, glow = Velvet.NeonPink) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
        ) {
            TopBar("Excuse Wrapped", onBack)
            Spacer(Modifier.height(12.dp))
            Box(
                Modifier.drawWithContent {
                    layer.record { this@drawWithContent.drawContent() }
                    drawLayer(layer)
                },
            ) {
                WrapPoster(wrap, persona, busiestLabel, dateRange)
            }
            Spacer(Modifier.height(18.dp))
            PrimaryButton(
                "Share my week",
                onClick = { scope.launch { runCatching { layer.toImageBitmap() }.getOrNull()?.let(onShare) } },
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(10.dp))
            SecondaryButton("Back to the door", onClick = onBack, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(12.dp))
        }
    }
}

/** The shareable 9:16 card. Drawn entirely in Compose so the shared image matches the screen. */
@Composable
fun WrapPoster(wrap: WeeklyWrap, persona: Persona, busiestLabel: String?, dateRange: String, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(28.dp)
    Box(
        modifier
            .fillMaxWidth()
            .aspectRatio(9f / 16f)
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Color(0xFF2A0A1C), Velvet.Night, Color(0xFF14091F))))
            .border(1.5.dp, Brush.verticalGradient(listOf(Velvet.BrassLight, Velvet.BrassDark)), shape),
    ) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(
                Brush.radialGradient(
                    listOf(Velvet.NeonPink.copy(alpha = 0.35f), Color.Transparent),
                    center = Offset(size.width / 2f, 0f),
                    radius = size.height * 0.55f,
                ),
            )
            drawRect(
                Brush.radialGradient(
                    listOf(Velvet.Brass.copy(alpha = 0.18f), Color.Transparent),
                    center = Offset(size.width / 2f, size.height),
                    radius = size.width,
                ),
            )
            // Curtain folds down the edges
            for (i in 0..5) {
                val w = size.width * 0.018f
                val x = i * w * 1.6f
                drawRect(Velvet.VelvetDeep.copy(alpha = 0.35f - i * 0.05f), topLeft = Offset(x, 0f), size = androidx.compose.ui.geometry.Size(w, size.height))
                drawRect(Velvet.VelvetDeep.copy(alpha = 0.35f - i * 0.05f), topLeft = Offset(size.width - x - w, 0f), size = androidx.compose.ui.geometry.Size(w, size.height))
            }
        }
        Column(
            Modifier.fillMaxSize().padding(horizontal = 26.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text("VELVET ROPE PRESENTS", style = MaterialTheme.typography.labelSmall, color = Velvet.Brass, letterSpacing = 3.sp)
            Spacer(Modifier.height(6.dp))
            NeonSign("EXCUSE\nWRAPPED", fontSize = 44.sp, flicker = false, modifier = Modifier.fillMaxWidth())
            Text(dateRange.uppercase(), style = MaterialTheme.typography.labelMedium, color = Velvet.TextDim)
            Spacer(Modifier.weight(0.6f))

            Text("YOUR TOP EXCUSE", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint, letterSpacing = 2.sp)
            Spacer(Modifier.height(4.dp))
            Text(
                wrap.topExcuse?.let { "“$it”" } ?: "“None. Wow.”",
                fontFamily = Anton,
                fontSize = 34.sp,
                lineHeight = 38.sp,
                color = Velvet.BrassLight,
                textAlign = TextAlign.Center,
            )
            if (wrap.topExcuse != null) {
                Text("used ${wrap.topExcuseCount}×", style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim)
            }
            Spacer(Modifier.weight(0.6f))

            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PosterStat("${wrap.walkAways}", "walked\naway", Velvet.Mint, Modifier.weight(1f))
                PosterStat("${wrap.visits}", "let\nin", Velvet.NeonPink, Modifier.weight(1f))
                PosterStat(wrap.keptPercent?.let { "$it%" } ?: "—", "promises\nkept", Velvet.BrassLight, Modifier.weight(1f))
            }
            Spacer(Modifier.height(10.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PosterStat("${wrap.minutesGranted}", "minutes\ngranted", Velvet.NeonCyan, Modifier.weight(1f))
                PosterStat("${wrap.backDoors}", "back-door\nsneaks", Velvet.Danger, Modifier.weight(1f))
                PosterStat("${wrap.pushes}", "times\npushed", Velvet.Amber, Modifier.weight(1f))
            }
            if (busiestLabel != null) {
                Spacer(Modifier.height(10.dp))
                Text("Most-knocked door: $busiestLabel", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
            }
            Spacer(Modifier.weight(0.6f))

            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                PersonaPortrait(persona, 54.dp)
                Spacer(Modifier.width(10.dp))
                SpeechBubble(wrap.verdict, Modifier.weight(1f).padding(top = 8.dp), typewriter = false)
            }
            Spacer(Modifier.weight(0.4f))
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                TierPill(wrap.tier)
                Spacer(Modifier.width(8.dp))
                Text("TRUST ${wrap.trust}/100", style = MaterialTheme.typography.labelMedium, color = Velvet.Text, modifier = Modifier.weight(1f))
                Text("the app with a bouncer", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint)
            }
        }
    }
}

@Composable
private fun PosterStat(value: String, label: String, accent: Color, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier
            .clip(shape)
            .background(Color.Black.copy(alpha = 0.35f))
            .border(1.dp, accent.copy(alpha = 0.4f), shape)
            .padding(vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(value, fontFamily = Anton, fontSize = 26.sp, lineHeight = 28.sp, color = accent)
        Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim, textAlign = TextAlign.Center, lineHeight = 12.sp, fontSize = 9.sp)
    }
}

