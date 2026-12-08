package com.velvetrope.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.cardBrush
import com.velvetrope.app.ui.theme.cardInk
import com.velvetrope.core.Tier

/** Guest Status shown as a metal membership card. */
@Composable
fun StatusCard(trust: Int, modifier: Modifier = Modifier, memberName: String = "GUEST") {
    val tier = Tier.of(trust)
    val ink = tier.cardInk()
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
        // Diagonal sheen stripes and a faint rope watermark
        Canvas(Modifier.fillMaxSize()) {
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
        Column(Modifier.fillMaxSize().padding(22.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("VELVET ROPE", fontFamily = Anton, fontSize = 15.sp, letterSpacing = 3.sp, color = ink.copy(alpha = 0.8f), modifier = Modifier.weight(1f))
                Text("GUEST STATUS", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.7f))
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
                    if (next != null) "${next.minScore - trust} PTS TO ${next.label.uppercase()}" else "TOP OF THE LIST",
                    style = MaterialTheme.typography.labelMedium,
                    color = ink.copy(alpha = 0.75f),
                )
            }
            Spacer(Modifier.height(6.dp))
            Text("MEMBER · $memberName", style = MaterialTheme.typography.labelSmall, color = ink.copy(alpha = 0.55f))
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
