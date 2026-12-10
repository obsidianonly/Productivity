package com.velvetrope.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class UsageTest {
    private val zone: ZoneId = ZoneId.of("Asia/Bangkok")
    private val tiktok = "com.zhiliaoapp.musically"
    private val insta = "com.instagram.android"
    private val me = "com.velvetrope.app"
    private val sec = 1000L
    private val min = 60_000L
    private fun at(day: Int, hour: Int, minute: Int = 0, second: Int = 0): Long =
        LocalDateTime.of(2026, 12, day, hour, minute, second).atZone(zone).toInstant().toEpochMilli()

    private fun fg(t: Long, app: String) = UsageEvent(t, app, UsageKind.FOREGROUND)
    private fun bg(t: Long, app: String) = UsageEvent(t, app, UsageKind.BACKGROUND)
    private fun off(t: Long) = UsageEvent(t, "android", UsageKind.SCREEN_OFF)

    @Test fun foregroundToBackgroundIsOneSession() {
        val t = at(9, 20)
        val s = Sessions.build(listOf(fg(t, tiktok), bg(t + 5 * min, tiktok)), now = t + 60 * min)
        assertEquals(listOf(Session(tiktok, t, t + 5 * min)), s)
        assertEquals(5 * min, s.single().millis)
    }

    @Test fun nextAppClosesTheOpenOne() {
        val t = at(9, 20)
        val s = Sessions.build(listOf(fg(t, tiktok), fg(t + 3 * min, insta), bg(t + 4 * min, tiktok), bg(t + 7 * min, insta)), now = t + 60 * min)
        assertEquals(listOf(Session(tiktok, t, t + 3 * min), Session(insta, t + 3 * min, t + 7 * min)), s)
    }

    @Test fun screenOffClosesAndOpenSessionEndsNow() {
        val t = at(9, 20)
        val s = Sessions.build(listOf(fg(t, tiktok), off(t + 2 * min), fg(t + 10 * min, insta)), now = t + 12 * min)
        assertEquals(listOf(Session(tiktok, t, t + 2 * min), Session(insta, t + 10 * min, t + 12 * min)), s)
    }

    @Test fun eventsAfterNowAreIgnoredAndOrderDoesNotMatter() {
        val t = at(9, 20)
        val s = Sessions.build(listOf(bg(t + 2 * min, tiktok), fg(t, tiktok), fg(t + 30 * min, insta)), now = t + 10 * min)
        assertEquals(listOf(Session(tiktok, t, t + 2 * min)), s)
    }

    @Test fun shortGapsMergeLongOnesDoNot() {
        val t = at(9, 20)
        val merged = Sessions.build(listOf(fg(t, tiktok), bg(t + min, tiktok), fg(t + min + 10 * sec, tiktok), bg(t + 3 * min, tiktok)), now = t + 60 * min)
        assertEquals(listOf(Session(tiktok, t, t + 3 * min)), merged)
        val apart = Sessions.build(listOf(fg(t, tiktok), bg(t + min, tiktok), fg(t + min + 40 * sec, tiktok), bg(t + 3 * min, tiktok)), now = t + 60 * min)
        assertEquals(2, apart.size)
    }

    @Test fun theBouncerInterruptsAndIsDropped() {
        val t = at(9, 20)
        val events = listOf(fg(t, tiktok), fg(t + 1 * sec, me), fg(t + 20 * sec, tiktok), bg(t + 5 * min, tiktok))
        val s = Sessions.build(events, now = t + 60 * min, ignore = setOf(me))
        assertEquals(listOf(Session(tiktok, t, t + 1 * sec), Session(tiktok, t + 20 * sec, t + 5 * min)), s)
    }

    @Test fun usedBetweenClipsToTheWindow() {
        val t = at(9, 20)
        val s = listOf(Session(tiktok, t, t + 10 * min), Session(insta, t + 10 * min, t + 20 * min), Session(tiktok, t + 30 * min, t + 40 * min))
        assertEquals(10 * min, Sessions.usedBetween(s, tiktok, t + 5 * min, t + 35 * min))
        assertEquals(mapOf(tiktok to 10 * min, insta to 10 * min), Sessions.usedByApp(s, t + 5 * min, t + 35 * min))
    }

    @Test fun typicalVisitIsTheMedianOfRealVisits() {
        val t = at(9, 8)
        fun visits(vararg minutes: Int) = minutes.mapIndexed { i, m -> Session(tiktok, t + i * 60 * min, t + i * 60 * min + m * min) } +
            Session(tiktok, t + 50 * 60 * min, t + 50 * 60 * min + 10 * sec) // a glance, not a visit
        assertEquals(12, Baseline.typicalMinutes(visits(5, 12, 20), tiktok))
        // Even count: the lower middle, so the estimate leans low.
        assertEquals(5, Baseline.typicalMinutes(visits(1, 5, 12, 20), tiktok))
        assertEquals(Baseline.MIN, Baseline.typicalMinutes(visits(1, 1, 1), tiktok))
        assertEquals(Baseline.MAX, Baseline.typicalMinutes(visits(90, 120), tiktok))
        assertEquals(Baseline.FALLBACK, Baseline.typicalMinutes(visits(), tiktok))
        assertEquals(Baseline.FALLBACK, Baseline.typicalMinutes(visits(5, 12, 20), insta))
    }

    @Test fun summaryAveragesOverDaysWithData() {
        val s = listOf(
            Session(tiktok, at(7, 21), at(7, 22)),
            Session(insta, at(8, 9), at(8, 9, 30)),
            Session("com.android.chrome", at(9, 9), at(9, 10)),
            Session(tiktok, at(9, 22), at(9, 23, 30)),
        )
        val sum = UsageSummary.of(s, setOf(tiktok, insta), zone)
        assertEquals(3, sum.days)
        assertEquals(listOf(tiktok to 150 * min, insta to 30 * min), sum.perApp)
        assertEquals(180 * min, sum.total)
        assertEquals(60 * min, sum.perDay)
        assertTrue(sum.hasData)
        assertFalse(UsageSummary.of(emptyList(), setOf(tiktok), zone).hasData)
        assertEquals(1, UsageSummary.of(emptyList(), setOf(tiktok), zone).days)
    }
}
