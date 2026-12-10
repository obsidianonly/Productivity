package com.velvetrope.app.ui.research

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Velvet

/** The research library: five studies on three shelves, each opening into a plain-words summary. */
@Composable
fun ResearchScreen(onBack: () -> Unit, open: Study? = null) {
    var opened by rememberSaveable { mutableStateOf(open) }
    SpotlightBackdrop(curtains = false, glow = Velvet.Brass) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
        ) {
            TopBar("The research", onBack)
            Spacer(Modifier.height(4.dp))
            Text(
                "Why a rope at the door works. Five studies, in plain words.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.TextDim,
            )
            StudyGroup.entries.forEach { group ->
                Spacer(Modifier.height(24.dp))
                Shelf(group)
                Study.entries.filter { it.group == group }.forEach { study ->
                    Spacer(Modifier.height(10.dp))
                    StudyCard(study, opened == study) { opened = if (opened == study) null else study }
                }
            }
            Spacer(Modifier.height(20.dp))
        }
    }
}

@Composable
private fun Shelf(group: StudyGroup) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(group.accent))
        Spacer(Modifier.width(8.dp))
        Text(group.title.uppercase(), style = MaterialTheme.typography.labelMedium, color = group.accent, letterSpacing = 2.sp)
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f).height(1.dp).background(group.accent.copy(alpha = 0.3f)))
    }
}

@Composable
private fun StudyCard(study: Study, open: Boolean, onClick: () -> Unit) {
    val accent = study.group.accent
    val shape = RoundedCornerShape(22.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Velvet.Surface2.copy(alpha = 0.95f), Velvet.Surface.copy(alpha = 0.95f))))
            .border(1.dp, if (open) accent.copy(alpha = 0.6f) else Velvet.Outline.copy(alpha = 0.8f), shape)
            .clickable(onClickLabel = if (open) "Close" else "Read", onClick = onClick)
            .animateContentSize()
            .padding(14.dp),
    ) {
        if (!open) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                StudyArt(study, Modifier.size(76.dp))
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(study.headline, style = MaterialTheme.typography.titleSmall, color = Velvet.Text, fontWeight = FontWeight.SemiBold, maxLines = 2)
                    Spacer(Modifier.height(6.dp))
                    CiteChip(study, short = true)
                }
                Icon(Icons.Default.KeyboardArrowDown, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(22.dp))
            }
        } else {
            StudyArt(study, Modifier.fillMaxWidth().height(156.dp), corner = 16.dp)
            Spacer(Modifier.height(14.dp))
            Row(verticalAlignment = Alignment.Top) {
                Text(study.headline, style = MaterialTheme.typography.titleMedium, color = Velvet.Text, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                Icon(Icons.Default.KeyboardArrowUp, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(22.dp))
            }
            Spacer(Modifier.height(6.dp))
            CiteChip(study)
            Spacer(Modifier.height(14.dp))
            Text("WHAT THEY FOUND", style = MaterialTheme.typography.labelSmall, color = accent, letterSpacing = 1.5.sp)
            Spacer(Modifier.height(4.dp))
            Text(study.found, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text)
            Spacer(Modifier.height(12.dp))
            Column(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Velvet.Night.copy(alpha = 0.55f))
                    .border(1.dp, Velvet.Brass.copy(alpha = 0.3f), RoundedCornerShape(14.dp))
                    .padding(12.dp),
            ) {
                Text("AT THE DOOR", style = MaterialTheme.typography.labelSmall, color = Velvet.Brass, letterSpacing = 1.5.sp)
                Spacer(Modifier.height(2.dp))
                Text(study.atDoor, style = MaterialTheme.typography.bodyMedium, color = Velvet.BrassLight)
            }
            Spacer(Modifier.height(12.dp))
            Text(study.citation, style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint, fontSize = 11.sp, lineHeight = 15.sp)
        }
    }
}

@Composable
private fun CiteChip(study: Study, short: Boolean = false) {
    val accent = study.group.accent
    Text(
        if (short) study.shortCite else study.cite,
        style = MaterialTheme.typography.labelSmall,
        color = accent,
        maxLines = 1,
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(accent.copy(alpha = 0.1f))
            .border(1.dp, accent.copy(alpha = 0.4f), RoundedCornerShape(50))
            .padding(horizontal = 9.dp, vertical = 3.dp),
    )
}

/**
 * "From the research": one finding on a small brass-edged slip. Tappable inside the app (it opens the
 * study); on the gate it is left plain so the door stays quick.
 */
@Composable
fun ResearchSlip(text: String, cite: String, modifier: Modifier = Modifier, onClick: (() -> Unit)? = null) {
    val shape = RoundedCornerShape(16.dp)
    Row(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Velvet.Surface.copy(alpha = 0.88f))
            .border(1.dp, Velvet.Brass.copy(alpha = 0.32f), shape)
            .then(if (onClick != null) Modifier.clickable(onClickLabel = "Read the study", onClick = onClick) else Modifier)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        BookGlyph(Modifier.size(26.dp))
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text("FROM THE RESEARCH", style = MaterialTheme.typography.labelSmall, color = Velvet.Brass, letterSpacing = 1.5.sp)
            Spacer(Modifier.height(2.dp))
            Text(text, style = MaterialTheme.typography.bodySmall, color = Velvet.Text)
            Spacer(Modifier.height(3.dp))
            Text(cite, style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint, fontSize = 11.sp, lineHeight = 14.sp)
        }
        if (onClick != null) {
            Spacer(Modifier.width(6.dp))
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = Velvet.TextDim, modifier = Modifier.size(20.dp))
        }
    }
}

/** A slip for one study, with its own line and cite. */
@Composable
fun ResearchSlip(study: Study, modifier: Modifier = Modifier, text: String = study.slip, onClick: (() -> Unit)? = null) =
    ResearchSlip(text, study.cite, modifier, onClick)

/** An open book in brass line. */
@Composable
private fun BookGlyph(modifier: Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val spine = Offset(w / 2f, h * 0.86f)
        fun page(dir: Float) = Path().apply {
            moveTo(w / 2f, h * 0.24f)
            quadraticTo(w / 2f + dir * w * 0.22f, h * 0.12f, w / 2f + dir * w * 0.46f, h * 0.2f)
            lineTo(w / 2f + dir * w * 0.46f, h * 0.78f)
            quadraticTo(w / 2f + dir * w * 0.22f, h * 0.7f, spine.x, spine.y)
            close()
        }
        listOf(-1f, 1f).forEach { dir ->
            val p = page(dir)
            drawPath(p, Velvet.Brass.copy(alpha = 0.16f))
            drawPath(p, Velvet.Brass, style = Stroke(1.5.dp.toPx()))
        }
        drawLine(Velvet.Brass, Offset(w / 2f, h * 0.24f), spine, strokeWidth = 1.5.dp.toPx())
    }
}
