package com.velvetrope.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet

/** A dark card with a hairline border, the basic building block of every screen. */
@Composable
fun SectionCard(
    modifier: Modifier = Modifier,
    title: String? = null,
    trailing: (@Composable RowScope.() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = RoundedCornerShape(24.dp)
    Column(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Velvet.Surface2.copy(alpha = 0.92f), Velvet.Surface.copy(alpha = 0.92f))))
            .border(1.dp, Velvet.Outline.copy(alpha = 0.8f), shape)
            .padding(20.dp),
    ) {
        if (title != null || trailing != null) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                if (title != null) {
                    Text(title.uppercase(), style = MaterialTheme.typography.labelMedium, color = Velvet.Brass, modifier = Modifier.weight(1f))
                }
                trailing?.invoke(this)
            }
            Spacer(Modifier.height(14.dp))
        }
        content()
    }
}

@Composable
fun PrimaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) {
    val shape = RoundedCornerShape(18.dp)
    Box(
        modifier
            .heightIn(min = 58.dp)
            .clip(shape)
            .background(
                if (enabled) Brush.horizontalGradient(listOf(Velvet.VelvetDeep, Velvet.VelvetRed, Velvet.NeonPink))
                else Brush.horizontalGradient(listOf(Velvet.Surface2, Velvet.Surface2)),
            )
            .border(1.dp, if (enabled) Velvet.NeonPink.copy(alpha = 0.6f) else Velvet.Outline, shape)
            .clickable(enabled = enabled, onClick = onClick)
            .padding(horizontal = 24.dp, vertical = 16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text.uppercase(), fontFamily = Anton, fontSize = 20.sp, letterSpacing = 1.5.sp, color = if (enabled) Velvet.Text else Velvet.TextFaint)
    }
}

@Composable
fun SecondaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector? = null, color: Color = Velvet.Brass) {
    val shape = RoundedCornerShape(16.dp)
    Row(
        modifier
            .heightIn(min = 50.dp)
            .clip(shape)
            .border(1.5.dp, color.copy(alpha = 0.7f), shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        if (icon != null) {
            Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(text, style = MaterialTheme.typography.labelLarge, color = color)
    }
}

/** Quiet text-only action, e.g. "I'll pass". */
@Composable
fun GhostButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, color: Color = Velvet.TextDim) {
    Text(
        text,
        style = MaterialTheme.typography.labelLarge,
        color = color,
        textAlign = TextAlign.Center,
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 14.dp),
    )
}

@Composable
fun StatTile(value: String, label: String, accent: Color, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(20.dp)
    Column(
        modifier
            .clip(shape)
            .background(Velvet.Surface)
            .border(1.dp, accent.copy(alpha = 0.35f), shape)
            .padding(vertical = 14.dp, horizontal = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(value, fontFamily = Anton, fontSize = 34.sp, color = accent, lineHeight = 36.sp)
        Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = Velvet.TextDim, textAlign = TextAlign.Center)
    }
}

/** App icon, or a monogram tile when the icon is unavailable. */
@Composable
fun AppIcon(icon: ImageBitmap?, label: String, size: Dp, modifier: Modifier = Modifier) {
    if (icon != null) {
        Image(icon, contentDescription = label, modifier = modifier.size(size).clip(RoundedCornerShape(size * 0.26f)))
    } else {
        Box(
            modifier
                .size(size)
                .clip(RoundedCornerShape(size * 0.26f))
                .background(Brush.linearGradient(listOf(Velvet.VelvetDeep, Velvet.Surface2))),
            contentAlignment = Alignment.Center,
        ) {
            Text(label.take(1).uppercase(), fontFamily = Anton, fontSize = (size.value * 0.45f).sp, color = Velvet.BrassLight)
        }
    }
}

/** Thin progress meter with a glowing fill. */
@Composable
fun GlowMeter(progress: Float, color: Color, modifier: Modifier = Modifier, track: Color = Color.Black.copy(alpha = 0.25f)) {
    Canvas(modifier.fillMaxWidth().height(10.dp)) {
        val r = CornerRadius(size.height / 2f)
        drawRoundRect(track, cornerRadius = r)
        val w = size.width * progress.coerceIn(0f, 1f)
        if (w > 0f) {
            drawRoundRect(color.copy(alpha = 0.35f), topLeft = Offset(0f, -size.height * 0.3f), size = Size(w, size.height * 1.6f), cornerRadius = r)
            drawRoundRect(color, size = Size(w, size.height), cornerRadius = r)
        }
    }
}

@Composable
fun StatusDot(ok: Boolean, modifier: Modifier = Modifier) {
    Box(
        modifier
            .size(10.dp)
            .clip(CircleShape)
            .background(if (ok) Velvet.Mint else Velvet.Danger),
    )
}
