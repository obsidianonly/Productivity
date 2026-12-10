package com.velvetrope.core

import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertTrue

class ChimesTest {
    @Test fun everyCueIsShortAndNotSilent() {
        for (cue in Cue.entries) {
            val pcm = Chimes.render(cue)
            assertTrue(pcm.size in Chimes.RATE / 10..Chimes.RATE * 3 / 2, "$cue is ${pcm.size} samples")
            assertTrue(pcm.any { abs(it.toInt()) > 1000 }, "$cue is silent")
        }
    }

    @Test fun peaksAtTheSameGentleLoudness() {
        for (cue in Cue.entries) {
            val peak = Chimes.render(cue).maxOf { abs(it.toInt()) }
            val target = Chimes.LOUDNESS * Short.MAX_VALUE
            assertTrue(abs(peak - target) < target * 0.02, "$cue peaks at $peak")
        }
    }

    @Test fun startsAndEndsQuietSoItNeverClicks() {
        for (cue in Cue.entries) {
            val pcm = Chimes.render(cue)
            assertTrue(abs(pcm.first().toInt()) < 200, "$cue starts at ${pcm.first()}")
            assertTrue(abs(pcm.last().toInt()) < 200, "$cue ends at ${pcm.last()}")
        }
    }

    @Test fun sameCueSameSound() {
        assertContentEquals(Chimes.render(Cue.WALK_AWAY), Chimes.render(Cue.WALK_AWAY))
    }

    @Test fun feelSettingsDefaultOnAndSurviveTheCodec() {
        val fresh = DoorCodec.decode("""{"onboarded":true}""")!!
        assertTrue(fresh.sounds && fresh.haptics)
        val quiet = DoorState(sounds = false, haptics = false)
        kotlin.test.assertEquals(quiet, DoorCodec.decode(DoorCodec.encode(quiet)))
    }
}
