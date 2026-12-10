package com.velvetrope.app.ui.onboarding

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.components.AppIcon
import com.velvetrope.app.ui.components.NeonSign
import com.velvetrope.app.ui.components.PrimaryButton
import com.velvetrope.app.ui.tab.TabInk
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.TimeText
import com.velvetrope.core.UsageSummary

/** The studies behind the first-run numbers. Short cites in the app; Settings lists them in full. */
object Research {
    /** Average daily social media time worldwide, February 2025. */
    const val WORLD_DAILY_MILLIS = 141 * 60_000L

    data class Source(val finding: String, val cite: String)

    val sources = listOf(
        Source("The average person spends 2h 21m a day on social media.", "DataReportal / We Are Social, Digital 2025 (via Statista)"),
        Source("Most phone checks are quick habits set off by cues, not decisions.", "Oulasvirta et al., Personal and Ubiquitous Computing, 2012"),
        Source("People's guesses about how much they use their phone don't match what the phone records.", "Andrews et al., PLOS ONE, 2015"),
        Source("Habitual scrolling feels less meaningful, and like losing control.", "Lukoff et al., Proc. ACM IMWUT, 2018"),
        Source(
            "A short pause before an app opens, with an easy way out, cut openings by 57% over six weeks. (The lead author works with the app one sec.)",
            "Grüning et al., PNAS, 2023",
        ),
    )
}

/** Page 1: what scrolling costs the average person, and why a bouncer works. */
@Composable
fun ColumnScope.ScrollTaxPage(onNext: () -> Unit) {
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
        Spacer(Modifier.height(18.dp))
        Text("THE SCROLL TAX", style = MaterialTheme.typography.labelLarge, color = Velvet.Brass, letterSpacing = 4.sp, modifier = Modifier.align(Alignment.CenterHorizontally))
        NeonSign("2H 21M", fontSize = 78.sp, flicker = false, modifier = Modifier.fillMaxWidth())
        Text(
            "a day on social media, for the average person.",
            style = MaterialTheme.typography.bodyLarge,
            color = Velvet.TextDim,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        Text(
            buildAnnotatedString {
                append("That's ")
                withStyle(SpanStyle(color = Velvet.Text, fontWeight = FontWeight.Bold)) { append(TimeText.perYear(Research.WORLD_DAILY_MILLIS)) }
                append(".")
            },
            style = MaterialTheme.typography.titleLarge,
            color = Velvet.TextDim,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().padding(top = 2.dp),
        )
        Spacer(Modifier.height(20.dp))
        Fact("HABIT", "Most checks are habits, not decisions.", "Oulasvirta et al., 2012")
        Fact("BLIND SPOT", "We guess wrong about how often we pick up the phone.", "Andrews et al., 2015")
        Fact("THE FIX", "A short pause, with an easy way out, cut app opens by 57%.", "Grüning et al., PNAS 2023")
        Spacer(Modifier.height(12.dp))
        Text(
            "That pause is the bouncer. The easy way out is the big green button.",
            style = MaterialTheme.typography.bodyMedium,
            color = Velvet.Text,
            fontWeight = FontWeight.Medium,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
    }
    Spacer(Modifier.height(12.dp))
    PrimaryButton("Meet your bouncer", onClick = onNext, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun Fact(tag: String, text: String, cite: String) {
    val shape = RoundedCornerShape(18.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .padding(vertical = 5.dp)
            .clip(shape)
            .background(Velvet.Surface.copy(alpha = 0.9f))
            .border(1.dp, Velvet.Outline, shape)
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        Text(
            tag,
            style = MaterialTheme.typography.labelSmall,
            color = Velvet.NeonPink,
            modifier = Modifier.width(90.dp).padding(top = 3.dp),
        )
        Column(Modifier.weight(1f)) {
            Text(text, style = MaterialTheme.typography.bodyMedium, color = Velvet.Text)
            Text(cite, style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint)
        }
    }
}

/** Last page: this phone's own week in the guarded apps, and what a bouncer could hand back. */
@Composable
fun ColumnScope.YourTimePage(summary: UsageSummary?, appLabel: (String) -> String, appIcon: (String) -> ImageBitmap?, onFinish: () -> Unit) {
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
        Spacer(Modifier.height(12.dp))
        Text("YOUR LAST 7 DAYS", style = MaterialTheme.typography.headlineMedium, color = Velvet.Text)
        val real = summary?.hasData == true
        Spacer(Modifier.height(4.dp))
        Text(
            if (real || summary == null) "Straight from your phone's own records. Nothing leaves it." else "Counted on your phone. Nothing leaves it.",
            style = MaterialTheme.typography.bodyMedium,
            color = Velvet.TextDim,
        )
        Spacer(Modifier.height(10.dp))
        val perDay = if (real) summary!!.perDay else Research.WORLD_DAILY_MILLIS
        when {
            summary == null -> Text("Reading your week…", style = MaterialTheme.typography.bodyMedium, color = Velvet.TextFaint)
            !real -> Text(
                "Your phone has no history for these apps yet, so here's the average.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.Amber,
            )
        }
        NeonSign(TimeText.short(perDay).uppercase(), fontSize = 68.sp, flicker = false, modifier = Modifier.fillMaxWidth())
        Text(
            if (real) "a day in your guest-list apps" else "a day, for the average person",
            style = MaterialTheme.typography.bodyLarge,
            color = Velvet.TextDim,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        Text(
            "= ${TimeText.perYear(perDay)}",
            style = MaterialTheme.typography.titleLarge,
            color = Velvet.Text,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().padding(top = 2.dp),
        )
        if (real) {
            Spacer(Modifier.height(16.dp))
            val top = summary!!.perApp.take(3)
            val most = top.first().second.coerceAtLeast(1)
            top.forEach { (app, total) -> AppBar(appLabel(app), appIcon(app), total.toFloat() / most, TimeText.short(total / summary.days) + " a day") }
        }
        Spacer(Modifier.height(16.dp))
        val shape = RoundedCornerShape(20.dp)
        Column(
            Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(Brush.verticalGradient(listOf(TabInk.Saved.copy(alpha = 0.18f), Velvet.Surface)))
                .border(1.dp, TabInk.Saved.copy(alpha = 0.5f), shape)
                .padding(16.dp),
        ) {
            Text("WHAT THE BOUNCER CAN DO", style = MaterialTheme.typography.labelMedium, color = Velvet.Brass)
            Spacer(Modifier.height(6.dp))
            Text(
                buildAnnotatedString {
                    append("The study cut app opens by more than half. Stop just 1 visit in 3 and you get ")
                    withStyle(SpanStyle(color = Velvet.Text, fontWeight = FontWeight.Bold)) { append(("≈ " + TimeText.perYear(perDay / 3) + " back").replace(' ', '\u00A0')) }
                    append(".")
                },
                style = MaterialTheme.typography.bodyLarge,
                color = Velvet.TextDim,
            )
            Spacer(Modifier.height(6.dp))
            Text("The Tab on your home screen keeps the count as you go.", style = MaterialTheme.typography.bodySmall, color = Velvet.TextFaint)
        }
    }
    Spacer(Modifier.height(12.dp))
    PrimaryButton("Open the door", onClick = onFinish, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun AppBar(label: String, icon: ImageBitmap?, share: Float, value: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        AppIcon(icon, label, 32.dp)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(label, style = MaterialTheme.typography.titleSmall, color = Velvet.Text, modifier = Modifier.weight(1f))
                Text(value, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
            }
            Spacer(Modifier.height(5.dp))
            Canvas(Modifier.fillMaxWidth().height(8.dp)) {
                val r = CornerRadius(size.height / 2f)
                drawRoundRect(Velvet.Surface2, cornerRadius = r)
                drawRoundRect(TabInk.Used, size = Size(size.width * share.coerceIn(0.03f, 1f), size.height), cornerRadius = r)
            }
        }
    }
}
