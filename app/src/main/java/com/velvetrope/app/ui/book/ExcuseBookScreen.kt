package com.velvetrope.app.ui.book

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.BrassTag
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TicketShape
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.ExcuseBook
import com.velvetrope.core.Excuses
import com.velvetrope.core.Persona
import com.velvetrope.core.SavedExcuse
import kotlinx.coroutines.delay
import java.time.Instant
import java.time.ZoneId
import java.time.temporal.ChronoUnit

/** The user's own excuses: three slots, the oldest torn out when a new one comes in. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ExcuseBookScreen(
    book: List<SavedExcuse>,
    persona: Persona,
    now: Long,
    onForget: (SavedExcuse) -> Unit,
    onRestore: (SavedExcuse) -> Unit,
    onWrite: (String) -> Unit,
    onBack: () -> Unit,
    zone: ZoneId = ZoneId.systemDefault(),
    initiallyTorn: SavedExcuse? = null,
) {
    var torn by remember { mutableStateOf(initiallyTorn) }
    LaunchedEffect(torn) {
        if (torn != null) {
            delay(5_000)
            torn = null
        }
    }
    val ordered = ExcuseBook.ordered(book)
    val nextToGo = ExcuseBook.nextToGo(book)

    SpotlightBackdrop(curtains = false) {
        Box(Modifier.fillMaxSize().systemBarsPadding().imePadding()) {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                TopBar("Excuse Book", onBack)
                Header(book.size, persona)
                for (slot in 0 until ExcuseBook.CAPACITY) {
                    val saved = ordered.getOrNull(slot)
                    if (saved == null) {
                        EmptySlot(slot + 1)
                    } else {
                        SavedSlot(
                            number = slot + 1,
                            saved = saved,
                            lastUsed = lastUsed(saved, now, zone),
                            nextToGo = saved.key == nextToGo?.key,
                            onTear = {
                                torn = saved
                                onForget(saved)
                            },
                        )
                    }
                }
                Spacer(Modifier.height(4.dp))
                WriteAhead(nextToGo, onWrite)
                Spacer(Modifier.height(4.dp))
                Text("HOUSE EXCUSES · ALWAYS ON THE MENU", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Excuses.presets.forEach { HouseChip(it.label) }
                }
                Text(
                    "Torn-out excuses stay in your history and in Excuse Wrapped. They just stop showing up at the door.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Velvet.TextFaint,
                )
                Spacer(Modifier.height(72.dp))
            }
            AnimatedVisibility(
                visible = torn != null,
                enter = fadeIn() + slideInVertically { it },
                exit = fadeOut() + slideOutVertically { it },
                modifier = Modifier.align(Alignment.BottomCenter).padding(16.dp),
            ) {
                val last = torn
                if (last != null) {
                    UndoBar("Tore out “${last.label}”") {
                        onRestore(last)
                        torn = null
                    }
                }
            }
        }
    }
}

@Composable
private fun Header(count: Int, persona: Persona) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(
                "Your own excuses. Only ${ExcuseBook.CAPACITY} fit. When a new one comes in, ${persona.displayName} tears out the one you used longest ago.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.TextDim,
            )
        }
        Spacer(Modifier.width(16.dp))
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            NeonSign("$count/${ExcuseBook.CAPACITY}", fontSize = 40.sp, flicker = false, color = if (count == ExcuseBook.CAPACITY) Velvet.NeonPink else Velvet.Brass)
            Text("SLOTS USED", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint)
        }
    }
}

@Composable
private fun SavedSlot(number: Int, saved: SavedExcuse, lastUsed: String, nextToGo: Boolean, onTear: () -> Unit) {
    val shape = TicketShape(notch = 10.dp, corner = 16.dp, notchAt = 0.5f)
    Column(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(Color(0xFF2A1A20), Velvet.Surface2, Velvet.Surface)), shape)
            .drawWithContent {
                drawContent()
                drawOutline(
                    shape.createOutline(size, layoutDirection, this),
                    if (nextToGo) Velvet.Amber else Velvet.Brass,
                    style = Stroke(1.6.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(8.dp.toPx(), 5.dp.toPx()))),
                )
            }
            .padding(start = 22.dp, end = 12.dp, top = 14.dp, bottom = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("NO. $number", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint, letterSpacing = 2.sp)
            Spacer(Modifier.width(10.dp))
            if (nextToGo) BrassTag("NEXT TO GO")
            Spacer(Modifier.weight(1f))
        }
        Spacer(Modifier.height(6.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    "“${saved.label}”",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    color = Velvet.Text,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Spacer(Modifier.height(4.dp))
                val uses = if (saved.uses == 0) "Not used yet" else "Used ${saved.uses}×"
                Text("$uses · $lastUsed", style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
            }
            Spacer(Modifier.width(8.dp))
            Column(
                Modifier
                    .clip(RoundedCornerShape(14.dp))
                    .clickable(onClick = onTear)
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text("✂", fontSize = 22.sp, color = Velvet.TextDim)
                Text("TEAR OUT", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint)
            }
        }
    }
}

@Composable
private fun EmptySlot(number: Int) {
    val shape = TicketShape(notch = 10.dp, corner = 16.dp, notchAt = 0.5f)
    Column(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .drawWithContent {
                drawContent()
                drawOutline(
                    shape.createOutline(size, layoutDirection, this),
                    Velvet.Outline,
                    style = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(8.dp.toPx(), 6.dp.toPx()))),
                )
            }
            .padding(start = 22.dp, end = 16.dp, top = 14.dp, bottom = 16.dp),
    ) {
        Text("NO. $number", style = MaterialTheme.typography.labelSmall, color = Velvet.TextFaint, letterSpacing = 2.sp)
        Spacer(Modifier.height(6.dp))
        Text("Empty slot", style = MaterialTheme.typography.titleMedium, color = Velvet.TextFaint)
        Text("Say something new at the door, or write one below.", style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint)
    }
}

@Composable
private fun WriteAhead(nextToGo: SavedExcuse?, onWrite: (String) -> Unit) {
    var text by remember { mutableStateOf("") }
    val shape = RoundedCornerShape(16.dp)
    val submit = {
        if (text.isNotBlank()) {
            onWrite(text)
            text = ""
        }
    }
    Column {
        Text("WRITE ONE IN ADVANCE", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
        Spacer(Modifier.height(8.dp))
        Row(
            Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(Velvet.Surface2)
                .border(1.dp, Velvet.Brass.copy(alpha = 0.6f), shape)
                .padding(start = 16.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f)) {
                if (text.isEmpty()) Text("e.g. Checking the group chat", style = MaterialTheme.typography.bodyLarge, color = Velvet.TextFaint)
                BasicTextField(
                    value = text,
                    onValueChange = { if (it.length <= 40) text = it },
                    singleLine = true,
                    textStyle = MaterialTheme.typography.bodyLarge.copy(color = Velvet.Text),
                    cursorBrush = SolidColor(Velvet.Brass),
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { submit() }),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            Text(
                "ADD",
                fontFamily = Anton,
                fontSize = 15.sp,
                letterSpacing = 1.sp,
                color = if (text.isBlank()) Velvet.TextFaint else Velvet.Night,
                modifier = Modifier
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (text.isBlank()) Velvet.Outline else Velvet.Brass)
                    .clickable(enabled = text.isNotBlank()) { submit() }
                    .padding(horizontal = 16.dp, vertical = 10.dp),
            )
        }
        if (nextToGo != null) {
            Spacer(Modifier.height(6.dp))
            Text("The book is full: adding one tears out “${nextToGo.label}”.", style = MaterialTheme.typography.bodySmall, color = Velvet.Amber)
        }
    }
}

@Composable
private fun HouseChip(label: String) {
    val shape = TicketShape(notch = 5.dp, corner = 9.dp)
    Text(
        label,
        style = MaterialTheme.typography.labelLarge,
        color = Velvet.TextDim,
        modifier = Modifier
            .clip(shape)
            .background(Velvet.Surface, shape)
            .border(1.dp, Velvet.Outline, shape)
            .padding(horizontal = 14.dp, vertical = 9.dp),
    )
}

@Composable
private fun UndoBar(text: String, onUndo: () -> Unit) {
    val shape = RoundedCornerShape(18.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Velvet.Surface2)
            .border(1.dp, Velvet.Brass.copy(alpha = 0.6f), shape)
            .padding(start = 18.dp, end = 8.dp, top = 8.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(Velvet.Amber))
        Spacer(Modifier.width(10.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
        Text(
            "UNDO",
            fontFamily = Anton,
            fontSize = 15.sp,
            letterSpacing = 1.sp,
            color = Velvet.Brass,
            modifier = Modifier
                .clip(RoundedCornerShape(12.dp))
                .clickable(onClick = onUndo)
                .padding(horizontal = 14.dp, vertical = 10.dp),
        )
    }
}

private fun lastUsed(saved: SavedExcuse, now: Long, zone: ZoneId): String {
    val day = Instant.ofEpochMilli(saved.lastUsedAt).atZone(zone).toLocalDate()
    val today = Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
    val prefix = if (saved.uses == 0) "written" else "last used"
    return when (val days = ChronoUnit.DAYS.between(day, today)) {
        0L -> "$prefix today"
        1L -> "$prefix yesterday"
        else -> "$prefix $days days ago"
    }
}
