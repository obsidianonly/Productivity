package com.velvetrope.core

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class LineBookTest {
    private val known = setOf("{app}", "{excuse}", "{count}", "{nth}", "{minutes}", "{offer}", "{tier}")

    @Test fun everyPersonaHasLinesForEverySituation() {
        for (persona in Persona.entries) for (situation in Situation.entries) {
            assertTrue(
                LineBook.lines(persona, situation).isNotEmpty(),
                "$persona has no lines for $situation",
            )
        }
    }

    @Test fun templatesOnlyUseKnownPlaceholders() {
        val placeholder = Regex("\\{[a-z]+\\}")
        for (persona in Persona.entries) for (situation in Situation.entries) {
            for (line in LineBook.lines(persona, situation)) {
                placeholder.findAll(line).forEach {
                    assertTrue(it.value in known, "Unknown ${it.value} in \"$line\"")
                }
            }
        }
    }

    @Test fun rendersAllPlaceholders() {
        val text = LineBook.render(
            "{app}|{excuse}|{count}|{nth}|{minutes}|{offer}|{tier}",
            LineVars(app = "TikTok", excuse = "Just 5 minutes", count = 4, minutes = 10, offer = 3, tier = "VIP"),
        )
        assertEquals("TikTok|Just 5 minutes|4|4th|10|3|VIP", text)
    }

    @Test fun ordinals() {
        val expected = mapOf(
            1 to "1st", 2 to "2nd", 3 to "3rd", 4 to "4th", 11 to "11th", 12 to "12th",
            13 to "13th", 21 to "21st", 22 to "22nd", 23 to "23rd", 101 to "101st", 111 to "111th",
        )
        expected.forEach { (n, s) -> assertEquals(s, ordinal(n)) }
    }

    @Test fun pickNeverRepeatsTheLineItWasToldToAvoid() {
        val lines = LineBook.lines(Persona.BIG_MO, Situation.GREETING)
        assertTrue(lines.size > 1)
        val random = Random(7)
        var last: Int? = null
        repeat(50) {
            val picked = LineBook.pick(Persona.BIG_MO, Situation.GREETING, LineVars(app = "TikTok"), random, avoid = last)
            assertNotEquals(last, picked.index)
            assertTrue("{" !in picked.text)
            last = picked.index
        }
    }
}
