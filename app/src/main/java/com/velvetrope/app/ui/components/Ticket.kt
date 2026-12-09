package com.velvetrope.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet

/** Rounded ticket with half-circle notches cut into the left and right edges. */
class TicketShape(private val notch: Dp = 9.dp, private val corner: Dp = 12.dp, private val notchAt: Float = 0.5f) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val n = with(density) { notch.toPx() }.coerceAtMost(size.height / 2.2f)
        val c = with(density) { corner.toPx() }.coerceAtMost(size.height / 2f)
        val y = size.height * notchAt
        val path = Path().apply {
            moveTo(c, 0f)
            lineTo(size.width - c, 0f)
            quadraticTo(size.width, 0f, size.width, c)
            lineTo(size.width, y - n)
            arcTo(Rect(Offset(size.width, y), n), 270f, -180f, false)
            lineTo(size.width, size.height - c)
            quadraticTo(size.width, size.height, size.width - c, size.height)
            lineTo(c, size.height)
            quadraticTo(0f, size.height, 0f, size.height - c)
            lineTo(0f, y + n)
            arcTo(Rect(Offset(0f, y), n), 90f, -180f, false)
            lineTo(0f, c)
            quadraticTo(0f, 0f, c, 0f)
            close()
        }
        return Outline.Generic(path)
    }
}

/** A choice styled as a small ticket. */
@Composable
fun TicketChip(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    badge: String? = null,
    /** The user's own excuse from the Excuse Book: drawn with a dashed brass edge. */
    dashed: Boolean = false,
) {
    val shape = TicketShape(notch = 6.dp, corner = 10.dp)
    val border by animateColorAsState(if (selected) Velvet.Brass else Velvet.Outline, label = "chipBorder")
    Row(
        modifier
            .clip(shape)
            .background(if (selected) Brush.linearGradient(listOf(Velvet.VelvetDeep, Velvet.VelvetRed)) else Brush.linearGradient(listOf(Velvet.Surface2, Velvet.Surface)), shape)
            .then(
                if (dashed) {
                    Modifier.drawWithContent {
                        drawContent()
                        val outline = shape.createOutline(size, layoutDirection, this)
                        drawOutline(
                            outline,
                            Velvet.Brass,
                            style = Stroke(1.6.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(7.dp.toPx(), 4.dp.toPx()))),
                        )
                    }
                } else {
                    Modifier.border(1.5.dp, border, shape)
                },
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 13.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(text, style = MaterialTheme.typography.labelLarge, color = Velvet.Text)
        if (badge != null) {
            Spacer(Modifier.width(8.dp))
            Text(
                badge,
                style = MaterialTheme.typography.labelSmall,
                color = Velvet.Night,
                modifier = Modifier.background(Velvet.Brass, TicketShape(2.dp, 4.dp)).padding(horizontal = 6.dp, vertical = 2.dp),
            )
        }
    }
}

/** The pass handed over when the rope opens. */
@Composable
fun AdmitTicket(appLabel: String, minutes: Int, validUntil: String, serial: String, modifier: Modifier = Modifier) {
    val shape = TicketShape(notch = 13.dp, corner = 16.dp, notchAt = 0.68f)
    Column(
        modifier
            .shadow(24.dp, shape, ambientColor = Velvet.Brass, spotColor = Velvet.Brass)
            .background(Brush.linearGradient(listOf(Velvet.BrassLight, Velvet.Brass, Color(0xFFD39B4E))), shape)
            .padding(horizontal = 26.dp, vertical = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("BOUNCER · GUEST PASS", style = MaterialTheme.typography.labelSmall, color = Velvet.Night.copy(alpha = 0.7f))
        Text("ADMIT ONE", fontFamily = Anton, fontSize = 46.sp, color = Velvet.Night, letterSpacing = 2.sp)
        Text(appLabel, style = MaterialTheme.typography.titleLarge, color = Velvet.VelvetDeep, textAlign = TextAlign.Center)
        Spacer(Modifier.height(14.dp))
        Canvas(Modifier.fillMaxWidth().height(2.dp)) {
            drawLine(
                Velvet.Night.copy(alpha = 0.45f), Offset(0f, 0f), Offset(size.width, 0f),
                strokeWidth = size.height, pathEffect = PathEffect.dashPathEffect(floatArrayOf(14f, 10f)),
            )
        }
        Spacer(Modifier.height(12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            TicketField("TIME", "$minutes MIN")
            TicketField("VALID UNTIL", validUntil)
            TicketField("NO.", serial)
        }
    }
}

@Composable
private fun TicketField(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = Velvet.Night.copy(alpha = 0.6f))
        Text(value, fontFamily = Anton, fontSize = 20.sp, color = Velvet.Night, fontWeight = FontWeight.Normal)
    }
}

/** Little brass "now serving" style tag. */
@Composable
fun BrassTag(text: String, modifier: Modifier = Modifier) {
    Box(
        modifier
            .background(Velvet.brassBrush, TicketShape(3.dp, 5.dp))
            .padding(horizontal = 10.dp, vertical = 4.dp),
    ) {
        Text(text, style = MaterialTheme.typography.labelSmall, color = Velvet.Night)
    }
}
