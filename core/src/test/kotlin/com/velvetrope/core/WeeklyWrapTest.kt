package com.velvetrope.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class WeeklyWrapTest {
    private val zone: ZoneId = ZoneId.of("UTC")
    private val engine = DoorEngine(zone)
    private val tiktok = "tiktok"
    private val yt = "youtube"
    private fun at(day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    @Test fun summarisesTheLastSevenDays() {
        var s = DoorState()
        s = engine.enter(s, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(1, 9)) // older than 7 days before the 9th
        s = engine.enter(s, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(3, 9))
        s = engine.onExpiry(s, tiktok, false, at(3, 9, 5)).state
        s = engine.enter(s, tiktok, Excuses.JUST_FIVE, 10, 5, false, at(4, 9))
        s = engine.onExpiry(s, tiktok, true, at(4, 9, 5)).state
        s = engine.checkBroken(s, tiktok, at(4, 9, 7))!!
        s = engine.enter(s, yt, Excuses.BORED, 20, 20, true, at(5, 9))
        s = engine.walkAway(s, tiktok, Excuses.BORED, at(6, 9))
        s = engine.walkAway(s, yt, null, at(7, 9))

        val wrap = WeeklyWrap.compute(s, now = at(9, 12), persona = Persona.BIG_MO)
        assertEquals(3, wrap.visits)
        assertEquals(2, wrap.walkAways)
        assertEquals(1, wrap.promisesKept)
        assertEquals(1, wrap.promisesBroken)
        assertEquals(50, wrap.keptPercent)
        assertEquals(30, wrap.minutesGranted)
        assertEquals("Just 5 minutes", wrap.topExcuse)
        assertEquals(2, wrap.topExcuseCount)
        assertEquals(tiktok, wrap.busiestApp)
        assertEquals(5, wrap.knocks)
        assertEquals(1, wrap.pushes)
        assertTrue(wrap.verdict.isNotBlank())
    }

    @Test fun doorLogCountsEveryKnockPerApp() {
        var s = DoorState()
        s = engine.enter(s, tiktok, Excuses.JUST_FIVE, 5, 5, false, at(3, 9))
        s = engine.enter(s, tiktok, Excuses.BORED, 10, 10, false, at(4, 9))
        s = engine.walkAway(s, tiktok, null, at(5, 9))
        s = engine.backDoor(s, tiktok, at(6, 9))
        s = engine.onExpiry(s, tiktok, true, at(6, 9, 5)).state // stayed: not a new knock
        s = engine.enter(s, yt, Excuses.WORK, 20, 20, false, at(5, 10))
        s = engine.walkAway(s, yt, null, at(7, 9))
        s = engine.walkAway(s, "reddit", null, at(7, 10))

        val wrap = WeeklyWrap.compute(s, now = at(9, 12), persona = Persona.BIG_MO)
        assertEquals(7, wrap.knocks)
        assertEquals(1, wrap.backDoors)
        assertEquals(listOf(tiktok, yt, "reddit"), wrap.doors.map { it.app })
        assertEquals(DoorTally(tiktok, knocks = 4, entered = 2, walkedAway = 1, backDoors = 1, minutes = 15), wrap.doors[0])
        assertEquals(DoorTally(yt, knocks = 2, entered = 1, walkedAway = 1, backDoors = 0, minutes = 20), wrap.doors[1])
        assertEquals(tiktok, wrap.busiestApp)
    }

    @Test fun emptyWeek() {
        val wrap = WeeklyWrap.compute(DoorState(), now = at(9, 12), persona = Persona.NANA)
        assertEquals(0, wrap.visits)
        assertEquals(0, wrap.knocks)
        assertTrue(wrap.doors.isEmpty())
        assertNull(wrap.keptPercent)
        assertNull(wrap.topExcuse)
        assertTrue(wrap.verdict.isNotBlank())
    }
}

class DoorCodecTest {
    @Test fun roundTrips() {
        val engine = DoorEngine(ZoneId.of("UTC"))
        val s = engine.enter(
            DoorState(onboarded = true, persona = Persona.SARGE, guestList = setOf("a", "b"), doorMode = DoorMode.BANK_SAFE),
            "a", Excuses.custom("Group chat"), 10, 5, false, 1_000_000,
        )
        assertEquals(s, DoorCodec.decode(DoorCodec.encode(s)))
    }

    @Test fun corruptTextDecodesToNull() {
        assertNull(DoorCodec.decode("{not json"))
        assertNull(DoorCodec.decode(""))
    }

    @Test fun ignoresUnknownKeys() {
        val decoded = DoorCodec.decode("""{"onboarded":true,"someFutureField":42}""")
        assertEquals(true, decoded?.onboarded)
    }
}
