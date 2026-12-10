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
import androidx.compose.foundation.layout.widthIn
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PersonaPortrait
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TicketShape
import com.velvetrope.app.ui.components.TierPill
import com.velvetrope.app.ui.components.VelvetRope
import com.velvetrope.app.ui.research.ResearchSlip
import com.velvetrope.app.ui.research.Study
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorTally
import com.velvetrope.core.Insight
import com.velvetrope.core.Persona
import com.velvetrope.core.TimeText
import com.velvetrope.core.WeeklyWrap
import kotlinx.coroutines.launch

@Composable
fun WrappedScreen(
    wrap: WeeklyWrap,
    persona: Persona,
    dateRange: String,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    /** Gets the poster snapshot, or null if it couldn't be taken. */
    onShare: (ImageBitmap?) -> Unit,
    timeBack: Long? = null,
    insights: List<Insight> = emptyList(),
    formatHour: (Int) -> String = { "$it:00" },
    /** This week's average daily time in guarded apps, or null before any use. */
    youPerDay: Long? = null,
    onResearch: () -> Unit = {},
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
            Spacer(Modifier.height(6.dp))
            Box(
                Modifier.drawWithContent {
                    layer.record { this@drawWithContent.drawContent() }
                    drawLayer(layer)
                },
            ) {
                WrapPoster(wrap, persona, dateRange, appLabel, appIcon, timeBack = timeBack)
            }
            Spacer(Modifier.height(18.dp))
            PrimaryButton(
                "Share",
                onClick = { scope.launch { onShare(runCatching { layer.toImageBitmap() }.getOrNull()) } },
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(16.dp))
            NoticedCard(insights, persona, appLabel, formatHour)
            Spacer(Modifier.height(16.dp))
            ResearchSlip(
                Study.WORLD,
                text = Study.WORLD.slip + (youPerDay?.let { " You: ${TimeText.short(it)} a day on your guest list this week." } ?: ""),
                onClick = onResearch,
            )
            Spacer(Modifier.height(16.dp))
        }
    }
}

/** The shareable 9:16 story poster. Drawn entirely in Compose so the shared image matches the screen. */
@Composable
fun WrapPoster(
    wrap: WeeklyWrap,
    persona: Persona,
    dateRange: String,
    appLabel: (String) -> String,
    appIcon: (String) -> ImageBitmap?,
    modifier: Modifier = Modifier,
    timeBack: Long? = null,
) {
    val shape = RoundedCornerShape(28.dp)
    Box(
        modifier
            .fillMaxWidth()
            .aspectRatio(9f / 16f)
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Color(0xFF33091F), Velvet.Night, Velvet.Night, Color(0xFF1A0B24))))
            .border(1.5.dp, Brush.verticalGradient(listOf(Velvet.BrassLight, Velvet.BrassDark)), shape),
    ) {
        PosterLights()
        Column(
            Modifier.fillMaxSize().padding(horizontal = 22.dp, vertical = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("BOUNCER", fontFamily = Anton, fontSize = 14.sp, letterSpacing = 4.sp, color = Velvet.Brass, modifier = Modifier.weight(1f))
                Text(dateRange.uppercase(), style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim, letterSpacing = 1.sp)
            }
            Spacer(Modifier.height(4.dp))
            NeonSign("EXCUSE WRAPPED", fontSize = 34.sp, flicker = false, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.weight(0.5f))

            Knocks(wrap)
            if (timeBack != null && timeBack > 0) {
                Spacer(Modifier.height(8.dp))
                TimeBackChip(timeBack)
            }
            Spacer(Modifier.weight(0.6f))

            // The time-back chip takes a row's worth of room, so the log shows one app fewer.
            DoorLog(wrap.doors.take(if (timeBack != null && timeBack > 0) 3 else 4), appLabel, appIcon)
            Spacer(Modifier.weight(0.6f))

            TopExcuse(wrap)
            Spacer(Modifier.height(12.dp))

            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                PersonaPortrait(persona, 46.dp)
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text(persona.displayName.uppercase() + "'S VERDICT", style = MaterialTheme.typography.labelSmall, color = Velvet.Brass, letterSpacing = 1.5.sp)
                    Text(
                        "“${wrap.verdict}”",
                        style = MaterialTheme.typography.bodySmall,
                        fontStyle = FontStyle.Italic,
                        color = Velvet.Text,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            Spacer(Modifier.weight(0.4f))
            Footer(wrap)
        }
    }
}

/** Spotlights and curtain folds behind the poster. */
@Composable
private fun PosterLights() {
    Canvas(Modifier.fillMaxSize()) {
        drawRect(
            Brush.radialGradient(
                listOf(Velvet.NeonPink.copy(alpha = 0.38f), Color.Transparent),
                center = Offset(size.width / 2f, size.height * 0.2f),
                radius = size.width * 0.75f,
            ),
        )
        drawRect(
            Brush.radialGradient(
                listOf(Velvet.Brass.copy(alpha = 0.16f), Color.Transparent),
                center = Offset(size.width / 2f, size.height),
                radius = size.width,
            ),
        )
        for (i in 0..5) {
            val w = size.width * 0.018f
            val x = i * w * 1.6f
            val c = Velvet.VelvetDeep.copy(alpha = 0.35f - i * 0.05f)
            drawRect(c, topLeft = Offset(x, 0f), size = Size(w, size.height))
            drawRect(c, topLeft = Offset(size.width - x - w, 0f), size = Size(w, size.height))
        }
    }
}

@Composable
private fun Knocks(wrap: WeeklyWrap) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            "${wrap.knocks}",
            fontFamily = Anton,
            fontSize = 72.sp,
            lineHeight = 72.sp,
            color = Velvet.Text,
            style = MaterialTheme.typography.displayLarge.copy(
                shadow = androidx.compose.ui.graphics.Shadow(Velvet.NeonPink, Offset.Zero, 28f),
            ),
        )
        Text(
            if (wrap.knocks == 1) "KNOCK AT THE DOOR" else "KNOCKS AT THE DOOR",
            style = MaterialTheme.typography.labelMedium,
            color = Velvet.NeonPink,
            letterSpacing = 3.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(summary(wrap), style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim, textAlign = TextAlign.Center)
    }
}

private fun summary(wrap: WeeklyWrap): String = when {
    wrap.knocks == 0 -> "Not a single knock. The door got lonely."
    wrap.walkAways == 0 -> "You never walked away. Not once."
    wrap.walkAways == 1 -> "You walked away once. It's a start."
    else -> "You walked away ${wrap.walkAways} times."
}

/** The apps knocked on most, with a neon bar each. */
@Composable
private fun DoorLog(doors: List<DoorTally>, appLabel: (String) -> String, appIcon: (String) -> ImageBitmap?) {
    Column(Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("THE DOOR LOG", style = MaterialTheme.typography.labelSmall, color = Velvet.Brass, letterSpacing = 2.sp)
            Spacer(Modifier.width(8.dp))
            Box(Modifier.weight(1f).height(1.dp).background(Velvet.Brass.copy(alpha = 0.35f)))
            Spacer(Modifier.width(8.dp))
            Text("KNOCKS", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint, letterSpacing = 2.sp)
        }
        Spacer(Modifier.height(8.dp))
        if (doors.isEmpty()) {
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                VelvetRope(open = false, modifier = Modifier.width(210.dp).height(58.dp))
                Spacer(Modifier.height(6.dp))
                Text("Nobody came to the door this week. Legendary.", style = MaterialTheme.typography.bodyMedium, color = Velvet.TextDim, textAlign = TextAlign.Center)
            }
            return
        }
        val top = doors.first().knocks.coerceAtLeast(1)
        doors.forEachIndexed { i, door ->
            if (i > 0) Spacer(Modifier.height(8.dp))
            DoorRow(i + 1, door, appLabel(door.app), appIcon(door.app), door.knocks.toFloat() / top)
        }
    }
}

@Composable
private fun DoorRow(rank: Int, door: DoorTally, label: String, icon: ImageBitmap?, share: Float) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(
            "$rank",
            fontFamily = Anton,
            fontSize = 18.sp,
            color = if (rank == 1) Velvet.BrassLight else Velvet.TextFaint,
            textAlign = TextAlign.Center,
            modifier = Modifier.width(18.dp),
        )
        Spacer(Modifier.width(8.dp))
        AppIcon(icon, label, 30.dp)
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text(
                    label,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold,
                    color = Velvet.Text,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.widthIn(max = 110.dp),
                )
                Spacer(Modifier.width(8.dp))
                Text(
                    split(door),
                    fontSize = 10.sp,
                    lineHeight = 12.sp,
                    color = Velvet.TextDim,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f).padding(bottom = 2.dp),
                )
                Text("${door.knocks}", fontFamily = Anton, fontSize = 20.sp, lineHeight = 22.sp, color = if (rank == 1) Velvet.NeonPink else Velvet.Text)
            }
            Spacer(Modifier.height(4.dp))
            NeonBar(share, rank == 1)
        }
    }
}

@Composable
private fun NeonBar(share: Float, leader: Boolean) {
    Canvas(Modifier.fillMaxWidth().height(6.dp)) {
        val r = CornerRadius(size.height / 2f)
        drawRoundRect(Color.White.copy(alpha = 0.07f), cornerRadius = r)
        val w = (size.width * share.coerceIn(0f, 1f)).coerceAtLeast(size.height)
        val colors = if (leader) listOf(Velvet.VelvetRed, Velvet.NeonPink) else listOf(Velvet.VelvetDeep, Velvet.VelvetRed)
        drawRoundRect(colors.last().copy(alpha = 0.35f), Offset(0f, -size.height * 0.4f), Size(w, size.height * 1.8f), r)
        drawRoundRect(Brush.horizontalGradient(colors, endX = w), Offset.Zero, Size(w, size.height), r)
    }
}

/** "4 let in · 2 walked away · 1 snuck in", each number in its colour. */
private fun split(door: DoorTally) = buildAnnotatedString {
    val parts = listOfNotNull(
        if (door.entered > 0) Triple(door.entered, "in", Velvet.NeonPink) else null,
        if (door.walkedAway > 0) Triple(door.walkedAway, "walked", Velvet.Mint) else null,
        if (door.backDoors > 0) Triple(door.backDoors, "snuck", Velvet.Danger) else null,
    )
    parts.forEachIndexed { i, (n, what, color) ->
        if (i > 0) append(" · ")
        withStyle(SpanStyle(color = color, fontWeight = FontWeight.Bold)) { append("$n") }
        append(" $what")
    }
}

/** The week's favourite excuse, printed on a brass ticket. */
@Composable
private fun TopExcuse(wrap: WeeklyWrap) {
    val shape = TicketShape(notch = 9.dp, corner = 14.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Velvet.brassBrush, shape)
            .padding(horizontal = 20.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text("TOP EXCUSE", style = MaterialTheme.typography.labelSmall, color = Velvet.Night.copy(alpha = 0.65f), letterSpacing = 2.sp)
            Text(
                wrap.topExcuse?.let { "“$it”" } ?: "“None. Wow.”",
                fontFamily = Anton,
                fontSize = 22.sp,
                lineHeight = 26.sp,
                color = Velvet.Night,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        if (wrap.topExcuse != null) {
            Spacer(Modifier.width(10.dp))
            Text("×${wrap.topExcuseCount}", fontFamily = Anton, fontSize = 30.sp, color = Velvet.VelvetDeep)
        }
    }
}

@Composable
private fun Footer(wrap: WeeklyWrap) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        TierPill(wrap.tier)
        FooterStat(wrap.keptPercent?.let { "$it%" } ?: "—", "kept")
        FooterStat("${wrap.minutesGranted}", "min")
        Spacer(Modifier.weight(1f))
        Text("bouncer", fontFamily = Anton, fontSize = 13.sp, letterSpacing = 1.sp, color = Velvet.TextFaint)
    }
}

@Composable
private fun FooterStat(value: String, label: String) {
    Row(verticalAlignment = Alignment.Bottom) {
        Text(value, fontFamily = Anton, fontSize = 15.sp, color = Velvet.BrassLight)
        Spacer(Modifier.width(3.dp))
        Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim, modifier = Modifier.padding(bottom = 2.dp))
    }
}
