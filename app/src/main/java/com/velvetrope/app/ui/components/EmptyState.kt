package com.velvetrope.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.Persona

/**
 * What a screen shows before there's anything to show: the bouncer alone under a spotlight,
 * the rope up behind him, and one line in his voice.
 */
@Composable
fun EmptyState(persona: Persona, title: String, line: String, modifier: Modifier = Modifier, compact: Boolean = false) {
    val portrait = if (compact) 64.dp else 92.dp
    Column(modifier.fillMaxWidth().padding(vertical = if (compact) 4.dp else 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.fillMaxWidth().height(portrait + if (compact) 34.dp else 46.dp), contentAlignment = Alignment.TopCenter) {
            Canvas(Modifier.matchParentSize()) {
                // A cone of light from above and the pool it leaves on the floor.
                val cx = size.width / 2f
                val beam = Path().apply {
                    moveTo(cx - size.height * 0.12f, 0f)
                    lineTo(cx + size.height * 0.12f, 0f)
                    lineTo(cx + size.height * 0.62f, size.height * 0.94f)
                    lineTo(cx - size.height * 0.62f, size.height * 0.94f)
                    close()
                }
                drawPath(beam, Brush.verticalGradient(listOf(Velvet.BrassLight.copy(alpha = 0.16f), Color.Transparent), endY = size.height))
                drawOval(
                    Brush.radialGradient(
                        listOf(Velvet.BrassLight.copy(alpha = 0.22f), Color.Transparent),
                        center = Offset(cx, size.height * 0.92f),
                        radius = size.height * 0.62f,
                    ),
                    topLeft = Offset(cx - size.height * 0.66f, size.height * 0.84f),
                    size = androidx.compose.ui.geometry.Size(size.height * 1.32f, size.height * 0.16f),
                )
            }
            VelvetRope(
                open = false,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .width(portrait * 2.6f)
                    .height(if (compact) 40.dp else 54.dp),
            )
            PersonaPortrait(persona, portrait, Modifier.padding(top = 2.dp))
        }
        Spacer(Modifier.height(10.dp))
        Text(title.uppercase(), fontFamily = Anton, fontSize = if (compact) 17.sp else 22.sp, letterSpacing = 1.sp, color = Velvet.BrassLight, textAlign = TextAlign.Center)
        Spacer(Modifier.height(4.dp))
        Text(
            line,
            style = MaterialTheme.typography.bodyMedium,
            fontStyle = FontStyle.Italic,
            color = Velvet.TextDim,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(horizontal = 8.dp),
        )
    }
}

/** A short line in each bouncer's voice for an empty screen. */
fun quietLine(persona: Persona, what: Quiet): String = when (what) {
    Quiet.LOG -> when (persona) {
        Persona.BIG_MO -> "Nobody's tried the door today. Keep it that way."
        Persona.NANA -> "Not a single knock today. I'm so proud I could cry."
        Persona.SARGE -> "NO ATTEMPTS ON THE DOOR TODAY! OUTSTANDING!"
        Persona.AMBROSE -> "A quiet door today. Most agreeable."
    }
    Quiet.TAB -> when (persona) {
        Persona.BIG_MO -> "Tab's empty. Walk away from me once and I start counting."
        Persona.NANA -> "Nothing on the tab yet, love. Walk away once and Nana starts counting."
        Persona.SARGE -> "TAB IS EMPTY! Walk away ONCE and the count begins!"
        Persona.AMBROSE -> "The tab is blank. Decline the door once, and I shall start keeping accounts."
    }
    Quiet.NOTICED -> when (persona) {
        Persona.BIG_MO -> "Give me a few weeks at the door. Then I'll tell you what I see."
        Persona.NANA -> "I need a little more time with you, dear. Then we'll have a chat."
        Persona.SARGE -> "NOT ENOUGH INTEL YET! Report back in a week!"
        Persona.AMBROSE -> "I shall reserve judgement until I've observed a little longer."
    }
}

enum class Quiet { LOG, TAB, NOTICED }
