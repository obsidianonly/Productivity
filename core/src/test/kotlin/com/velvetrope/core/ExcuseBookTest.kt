package com.velvetrope.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertSame
import kotlin.test.assertTrue

class ExcuseBookTest {
    private val video = Excuses.custom("Just one video")
    private val chat = Excuses.custom("Group chat")
    private val news = Excuses.custom("Checking the news")
    private val memes = Excuses.custom("Memes")

    private fun bookOf(vararg pairs: Pair<Excuse, Long>): List<SavedExcuse> =
        pairs.fold(emptyList()) { book, (excuse, at) -> ExcuseBook.use(book, excuse, at).book }

    @Test fun usingAnExcuseSavesIt() {
        val r = ExcuseBook.use(emptyList(), video, 100)
        assertEquals(listOf(SavedExcuse(video.key, "Just one video", addedAt = 100, lastUsedAt = 100, uses = 1)), r.book)
        assertNull(r.evicted)
    }

    @Test fun usingItAgainRefreshesIt() {
        val book = bookOf(video to 100, chat to 200)
        val again = ExcuseBook.use(book, Excuses.custom("just ONE   video"), 300).book
        val saved = again.single { it.key == video.key }
        assertEquals(2, saved.uses)
        assertEquals(300, saved.lastUsedAt)
        assertEquals(100, saved.addedAt)
        assertEquals("just ONE video", saved.label)
        assertEquals(2, again.size)
    }

    @Test fun houseExcusesAreNotSaved() {
        val r = ExcuseBook.use(emptyList(), Excuses.BORED, 100)
        assertTrue(r.book.isEmpty())
    }

    @Test fun fullBookTearsOutTheLeastRecentlyUsed() {
        val book = bookOf(video to 100, chat to 200, news to 300, video to 400) // chat is now the oldest
        assertEquals(chat.key, ExcuseBook.nextToGo(book)!!.key)
        val r = ExcuseBook.use(book, memes, 500)
        assertEquals(ExcuseBook.CAPACITY, r.book.size)
        assertEquals("Group chat", r.evicted!!.label)
        assertEquals(listOf(memes.key, video.key, news.key), ExcuseBook.ordered(r.book).map { it.key })
    }

    @Test fun nothingIsNextToGoUntilTheBookIsFull() {
        assertNull(ExcuseBook.nextToGo(bookOf(video to 100, chat to 200)))
    }

    @Test fun writingInAdvanceAddsAnUnusedExcuse() {
        val r = ExcuseBook.write(bookOf(video to 100), "  Recipe  hunting ", 200)
        val written = r.book.single { it.label == "Recipe hunting" }
        assertEquals(0, written.uses)
        assertEquals(200, written.lastUsedAt)
        assertNull(r.evicted)
    }

    @Test fun writingBlankOrAHouseExcuseChangesNothing() {
        val book = bookOf(video to 100)
        assertSame(book, ExcuseBook.write(book, "   ", 200).book)
        assertSame(book, ExcuseBook.write(book, "I'm bored", 200).book)
    }

    @Test fun forgetAndRestore() {
        val book = bookOf(video to 100, chat to 200)
        val torn = book.single { it.key == video.key }
        val after = ExcuseBook.forget(book, video.key)
        assertEquals(listOf(chat.key), after.map { it.key })
        val back = ExcuseBook.restore(after, torn).book
        assertEquals(book.toSet(), back.toSet())
    }

    @Test fun seedingKeepsTheNewestThreeFromHistory() {
        val events = listOf(
            DoorEvent(100, EventType.ENTERED, "a", video.key, video.label),
            DoorEvent(200, EventType.ENTERED, "a", chat.key, chat.label),
            DoorEvent(300, EventType.ENTERED, "a", Excuses.BORED.key, Excuses.BORED.label),
            DoorEvent(400, EventType.ENTERED, "a", news.key, news.label),
            DoorEvent(500, EventType.WALKED_AWAY, "a", memes.key, memes.label),
            DoorEvent(600, EventType.ENTERED, "a", video.key, video.label),
        )
        val book = ExcuseBook.seed(events)
        assertEquals(listOf(video.key, memes.key, news.key), ExcuseBook.ordered(book).map { it.key })
        val v = book.single { it.key == video.key }
        assertEquals(2, v.uses)
        assertEquals(100, v.addedAt)
        assertEquals(600, v.lastUsedAt)
    }
}
