package com.velvetrope.app.ui.wrapped

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.EmptyState
import com.velvetrope.app.ui.components.Quiet
import com.velvetrope.app.ui.components.SectionCard
import com.velvetrope.app.ui.components.quietLine
import com.velvetrope.app.ui.tab.TabInk
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.DmSans
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Insight
import com.velvetrope.core.Persona
import java.time.format.TextStyle
import java.util.Locale

/** F7: patterns from the last four weeks at the door, in plain sentences. */
@Composable
fun NoticedCard(insights: List<Insight>, persona: Persona, appLabel: (String) -> String, formatHour: (Int) -> String) {
    SectionCard(title = "What the bouncer noticed") {
        if (insights.isEmpty()) {
            EmptyState(persona, "Not enough to go on", quietLine(persona, Quiet.NOTICED), compact = true)
            return@SectionCard
        }
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            insights.forEach { insight ->
                val (mark, title, sub) = describe(insight, appLabel, formatHour)
                Row(verticalAlignment = Alignment.Top) {
                    Box(
                        Modifier
                            .size(34.dp)
                            .clip(CircleShape)
                            .background(Velvet.Surface)
                            .border(1.dp, Velvet.Brass.copy(alpha = 0.6f), CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(mark, fontFamily = Anton, fontSize = 15.sp, color = Velvet.BrassLight)
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(title, style = MaterialTheme.typography.titleSmall, color = Velvet.Text)
                        Text(sub, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
                    }
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        Text("From your last four weeks at the door.", fontFamily = DmSans, fontSize = 11.sp, fontWeight = FontWeight.Medium, color = Velvet.TextFaint)
    }
}

private fun describe(insight: Insight, appLabel: (String) -> String, formatHour: (Int) -> String): Triple<String, String, String> = when (insight) {
    is Insight.TopExcuseTime -> Triple(
        "“",
        "“${insight.excuse}” is your go-to excuse",
        "${insight.count} times, mostly ${insight.part.phrase}.",
    )
    is Insight.PeakHour -> Triple(
        "⏱",
        "Your weakest hour starts at ${formatHour(insight.hour)}",
        "${insight.knocks} knocks between ${formatHour(insight.hour)} and ${formatHour((insight.hour + 1) % 24)}.",
    )
    is Insight.WalkAwayChampion -> Triple(
        "↩",
        "You walk away from ${appLabel(insight.app)} the most",
        "${insight.count} times. That's the door doing its job.",
    )
    is Insight.BusiestDay -> {
        val day = insight.day.getDisplayName(TextStyle.FULL, Locale.US) + "s"
        Triple("7", "$day are your busiest nights", "${insight.knocks} knocks on $day in four weeks.")
    }
}

/** "≈ 4h back" chip for the poster. */
@Composable
fun TimeBackChip(millis: Long) {
    val shape = RoundedCornerShape(50)
    Row(
        Modifier
            .clip(shape)
            .background(TabInk.Saved.copy(alpha = 0.16f))
            .border(1.dp, TabInk.Saved.copy(alpha = 0.8f), shape)
            .padding(horizontal = 12.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(TabInk.Saved))
        Spacer(Modifier.width(8.dp))
        Text("≈ " + com.velvetrope.core.TimeText.short(millis) + " back", fontFamily = DmSans, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Velvet.Text)
        Spacer(Modifier.width(5.dp))
        Text("this week", fontFamily = DmSans, fontSize = 12.sp, color = Velvet.TextDim)
    }
}
