package com.velvetrope.app.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet

private val ExitGreenDeep = Color(0xFF13B872)
private val ExitGreen = Color(0xFF3EE89A)
private val ExitGreenLight = Color(0xFF9DFFCE)

/**
 * The biggest, brightest button on the door: a glowing green exit sign.
 * Used for the choice we want people to make (walk away, leave on time).
 */
@Composable
fun HeroExitButton(
    title: String,
    subtitle: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    animate: Boolean = true,
    icon: ImageVector = Icons.AutoMirrored.Filled.ExitToApp,
) {
    val breath = if (animate) {
        val t = rememberInfiniteTransition(label = "heroBreath")
        val v by t.animateFloat(0f, 1f, infiniteRepeatable(tween(1600, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "heroBreathValue")
        v
    } else {
        0.5f
    }
    val shape = RoundedCornerShape(24.dp)
    Box(
        modifier
            .fillMaxWidth()
            .graphicsLayer {
                val s = 1f + 0.018f * breath
                scaleX = s
                scaleY = s
            }
            .drawBehind {
                // Soft neon glow around the sign.
                val glow = 0.16f + 0.14f * breath
                for (i in 1..4) {
                    val spread = i * 5.dp.toPx()
                    drawRoundRect(
                        ExitGreen.copy(alpha = glow / i),
                        topLeft = Offset(-spread, -spread * 0.7f),
                        size = Size(size.width + spread * 2, size.height + spread * 1.4f),
                        cornerRadius = CornerRadius(24.dp.toPx() + spread),
                    )
                }
            }
            .clip(shape)
            .background(Brush.linearGradient(listOf(ExitGreenDeep, ExitGreen, ExitGreenLight)))
            .border(1.5.dp, Color.White.copy(alpha = 0.55f), shape)
            .clickable(onClick = onClick)
            .heightIn(min = 76.dp)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier
                    .size(46.dp)
                    .clip(CircleShape)
                    .background(Velvet.Night),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = ExitGreen, modifier = Modifier.size(24.dp))
            }
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(title.uppercase(), fontFamily = Anton, fontSize = 28.sp, lineHeight = 30.sp, letterSpacing = 1.5.sp, color = Velvet.Night)
                if (subtitle != null) {
                    Text(subtitle, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Velvet.Night.copy(alpha = 0.72f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
            Icon(
                Icons.AutoMirrored.Filled.KeyboardArrowRight,
                contentDescription = null,
                tint = Velvet.Night.copy(alpha = 0.7f),
                modifier = Modifier.size(30.dp),
            )
        }
    }
}
