package com.velvetrope.app.ui.guests

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.data.AppItem
import com.velvetrope.app.ui.components.AppRow
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DailyLimit
import com.velvetrope.core.TimeText
import com.velvetrope.core.Trust
import com.velvetrope.core.TrustEvent

@Composable
fun GuestListScreen(
    apps: List<AppItem>,
    guestList: Set<String>,
    onToggle: (String) -> Unit,
    onBack: () -> Unit,
    limits: Map<String, Int> = emptyMap(),
    usedToday: Map<String, Int> = emptyMap(),
    onLimit: (String, Int?) -> Unit = { _, _ -> },
    /** The app whose limit picker starts open (for previews). */
    initiallyOpen: String? = null,
) {
    var open by rememberSaveable { mutableStateOf(initiallyOpen) }
    SpotlightBackdrop(curtains = false) {
        Column(Modifier.fillMaxSize().systemBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp)) {
            TopBar("Guest list", onBack)
            Spacer(Modifier.height(8.dp))
            Text(
                "Ticked apps need a reason to open. Tap the pill to give one a daily limit.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.TextDim,
            )
            Spacer(Modifier.height(12.dp))
            LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                items(apps, key = { it.pkg }) { app ->
                    val checked = app.pkg in guestList
                    val limit = limits[app.pkg]
                    Column {
                        AppRow(
                            app.label, app.icon, checked,
                            onToggle = { onToggle(app.pkg) },
                            trailing = if (!checked) null else {
                                { LimitPill(limit, open = open == app.pkg) { open = if (open == app.pkg) null else app.pkg } }
                            },
                        )
                        AnimatedVisibility(
                            visible = checked && open == app.pkg,
                            enter = fadeIn() + expandVertically(),
                            exit = fadeOut() + shrinkVertically(),
                        ) {
                            LimitPicker(
                                limit = limit,
                                used = usedToday[app.pkg] ?: 0,
                                onPick = { onLimit(app.pkg, it) },
                            )
                        }
                    }
                }
            }
        }
    }
}

private fun limitText(minutes: Int): String = TimeText.short(minutes * 60_000L)

@Composable
private fun LimitPill(limit: Int?, open: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(50)
    val set = limit != null
    Text(
        if (set) "${limitText(limit!!)} a day" else "No limit",
        style = MaterialTheme.typography.labelMedium,
        fontWeight = if (set) FontWeight.SemiBold else FontWeight.Normal,
        color = if (set) Velvet.BrassLight else Velvet.TextFaint,
        modifier = Modifier
            .clip(shape)
            .background(if (set) Velvet.Brass.copy(alpha = 0.14f) else Color.Transparent)
            .border(1.dp, if (open || set) Velvet.Brass.copy(alpha = 0.7f) else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 5.dp),
    )
}

@Composable
private fun LimitPicker(limit: Int?, used: Int, onPick: (Int?) -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .padding(start = 66.dp, end = 4.dp, top = 2.dp, bottom = 10.dp),
    ) {
        Row(
            Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            LimitChip("Off", selected = limit == null) { onPick(null) }
            DailyLimit.OPTIONS.forEach { m -> LimitChip(limitText(m), selected = limit == m) { onPick(m) } }
        }
        Spacer(Modifier.height(6.dp))
        val usedText = if (used > 0) "Used today: ${limitText(used)}. " else ""
        Text(
            usedText + "Minutes of passes per day. Past it, pushing gets ${DailyLimit.PUSH_PAST} more for ${Trust.signed(TrustEvent.PUSHED.delta)} trust.",
            style = MaterialTheme.typography.bodySmall,
            color = Velvet.TextFaint,
            fontSize = 12.sp,
        )
    }
}

@Composable
private fun LimitChip(text: String, selected: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(10.dp)
    Text(
        text,
        style = MaterialTheme.typography.labelLarge,
        color = if (selected) Velvet.Night else Velvet.Text,
        fontWeight = FontWeight.SemiBold,
        modifier = Modifier
            .clip(shape)
            .background(if (selected) Velvet.Brass else Velvet.Surface2)
            .border(1.dp, if (selected) Velvet.BrassLight else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 7.dp),
    )
}
