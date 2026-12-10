package com.velvetrope.app.ui.nav

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Velvet

/** The four rooms of the club. */
enum class Tab(val label: String) {
    DOOR("Door"),
    TAB("The Tab"),
    WRAPPED("Wrapped"),
    OFFICE("Back office"),
}

/** The bar along the bottom: a brass hairline on top, four drawn icons, the current room lit up. */
@Composable
fun TabBar(selected: Tab, onSelect: (Tab) -> Unit, modifier: Modifier = Modifier) {
    Column(
        modifier
            .fillMaxWidth()
            .background(Brush.verticalGradient(listOf(Velvet.Surface, Velvet.Night))),
    ) {
        Box(
            Modifier
                .fillMaxWidth()
                .height(1.dp)
                .background(Brush.horizontalGradient(listOf(Color.Transparent, Velvet.Brass.copy(alpha = 0.55f), Color.Transparent))),
        )
        Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 6.dp, vertical = 6.dp)) {
            Tab.entries.forEach { tab ->
                TabItem(tab, tab == selected, Modifier.weight(1f)) { if (tab != selected) onSelect(tab) }
            }
        }
    }
}

@Composable
private fun TabItem(tab: Tab, on: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val ink by animateColorAsState(if (on) Velvet.Brass else Velvet.TextFaint, tween(220), label = "ink")
    val lit by animateFloatAsState(if (on) 1f else 0f, tween(220), label = "lit")
    Column(
        modifier
            .clip(RoundedCornerShape(16.dp))
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                role = Role.Tab,
                onClick = onClick,
            )
            .semantics { selected = on }
            .padding(vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(contentAlignment = Alignment.Center) {
            // A soft brass glow behind the lit icon.
            Box(
                Modifier
                    .size(width = 58.dp, height = 32.dp)
                    .graphicsLayer { alpha = lit; scaleX = 0.7f + 0.3f * lit }
                    .clip(RoundedCornerShape(50))
                    .background(Brush.radialGradient(listOf(Velvet.Brass.copy(alpha = 0.32f), Velvet.Brass.copy(alpha = 0.08f)))),
            )
            Canvas(Modifier.size(24.dp)) { drawTabIcon(tab, ink) }
        }
        Spacer(Modifier.height(4.dp))
        Text(
            tab.label,
            style = MaterialTheme.typography.labelSmall,
            fontSize = 11.sp,
            fontWeight = if (on) FontWeight.Bold else FontWeight.Medium,
            color = ink,
            maxLines = 1,
        )
    }
}

private fun DrawScope.drawTabIcon(tab: Tab, ink: Color) {
    val w = size.width
    val h = size.height
    val line = Stroke(1.8.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
    when (tab) {
        Tab.DOOR -> {
            // An arched club door with a brass knob.
            val door = Path().apply {
                moveTo(w * 0.24f, h * 0.9f)
                lineTo(w * 0.24f, h * 0.36f)
                cubicTo(w * 0.24f, h * 0.06f, w * 0.76f, h * 0.06f, w * 0.76f, h * 0.36f)
                lineTo(w * 0.76f, h * 0.9f)
            }
            drawPath(door, ink, style = line)
            drawLine(ink, Offset(w * 0.1f, h * 0.9f), Offset(w * 0.9f, h * 0.9f), strokeWidth = line.width, cap = StrokeCap.Round)
            drawCircle(ink, w * 0.06f, Offset(w * 0.62f, h * 0.58f))
        }
        Tab.TAB -> {
            // A receipt with a torn bottom edge.
            val left = w * 0.22f
            val right = w * 0.78f
            val top = h * 0.1f
            val bottom = h * 0.88f
            val teeth = 4
            val step = (right - left) / teeth
            val bill = Path().apply {
                moveTo(left, bottom)
                lineTo(left, top)
                lineTo(right, top)
                lineTo(right, bottom)
                for (i in teeth - 1 downTo 0) {
                    lineTo(left + step * i + step / 2f, bottom - h * 0.08f)
                    lineTo(left + step * i, bottom)
                }
            }
            drawPath(bill, ink, style = line)
            listOf(0.3f, 0.46f, 0.62f).forEachIndexed { i, y ->
                drawLine(ink, Offset(left + w * 0.12f, h * y), Offset(right - w * (if (i == 2) 0.22f else 0.12f), h * y), strokeWidth = 1.5.dp.toPx(), cap = StrokeCap.Round)
            }
        }
        Tab.WRAPPED -> {
            // A poster with a star on it.
            drawRoundRect(ink, Offset(w * 0.2f, h * 0.08f), Size(w * 0.6f, h * 0.84f), CornerRadius(w * 0.1f), style = line)
            val c = Offset(w * 0.5f, h * 0.46f)
            val star = Path().apply {
                for (i in 0 until 10) {
                    val r = if (i % 2 == 0) w * 0.2f else w * 0.085f
                    val a = Math.toRadians(-90.0 + i * 36.0)
                    val p = Offset(c.x + r * kotlin.math.cos(a).toFloat(), c.y + r * kotlin.math.sin(a).toFloat())
                    if (i == 0) moveTo(p.x, p.y) else lineTo(p.x, p.y)
                }
                close()
            }
            drawPath(star, ink)
            drawLine(ink, Offset(w * 0.34f, h * 0.76f), Offset(w * 0.66f, h * 0.76f), strokeWidth = 1.5.dp.toPx(), cap = StrokeCap.Round)
        }
        Tab.OFFICE -> {
            // The back office key.
            val head = Offset(w * 0.3f, h * 0.5f)
            drawCircle(ink, w * 0.17f, head, style = line)
            drawCircle(ink, w * 0.05f, head)
            drawLine(ink, Offset(w * 0.47f, h * 0.5f), Offset(w * 0.9f, h * 0.5f), strokeWidth = line.width, cap = StrokeCap.Round)
            drawLine(ink, Offset(w * 0.72f, h * 0.5f), Offset(w * 0.72f, h * 0.66f), strokeWidth = line.width, cap = StrokeCap.Round)
            drawLine(ink, Offset(w * 0.84f, h * 0.5f), Offset(w * 0.84f, h * 0.62f), strokeWidth = line.width, cap = StrokeCap.Round)
        }
    }
}
