package com.velvetrope.core

import kotlinx.serialization.Serializable

/** A custom excuse the user wrote, kept in the Excuse Book. */
@Serializable
data class SavedExcuse(
    val key: String,
    val label: String,
    val addedAt: Long,
    val lastUsedAt: Long,
    val uses: Int = 0,
) {
    val excuse: Excuse get() = Excuse(key, label)
}

/**
 * The user's own excuses. Only [CAPACITY] fit; when a new one comes in and the book is full,
 * the one used longest ago is torn out. The five house excuses are not part of the book.
 */
object ExcuseBook {
    const val CAPACITY = 3

    /** The new book, and the excuse torn out to make room (if any). */
    data class Result(val book: List<SavedExcuse>, val evicted: SavedExcuse? = null)

    fun isCustom(key: String): Boolean = key.startsWith("custom:")

    /** The user just gave [excuse] at the door. */
    fun use(book: List<SavedExcuse>, excuse: Excuse, now: Long): Result {
        if (!isCustom(excuse.key) || excuse.label.isBlank()) return Result(book)
        val existing = book.firstOrNull { it.key == excuse.key }
        if (existing != null) {
            val refreshed = existing.copy(label = excuse.label, lastUsedAt = now, uses = existing.uses + 1)
            return Result(book.map { if (it.key == excuse.key) refreshed else it })
        }
        return add(book, SavedExcuse(excuse.key, excuse.label, addedAt = now, lastUsedAt = now, uses = 1))
    }

    /** Written in the book ahead of time, without going through the door. */
    fun write(book: List<SavedExcuse>, text: String, now: Long): Result {
        val excuse = Excuses.custom(text)
        if (excuse.label.isBlank() || Excuses.presets.any { it.label.equals(excuse.label, ignoreCase = true) }) return Result(book)
        val existing = book.firstOrNull { it.key == excuse.key }
        if (existing != null) {
            return Result(book.map { if (it.key == excuse.key) it.copy(label = excuse.label, lastUsedAt = now) else it })
        }
        return add(book, SavedExcuse(excuse.key, excuse.label, addedAt = now, lastUsedAt = now, uses = 0))
    }

    fun forget(book: List<SavedExcuse>, key: String): List<SavedExcuse> = book.filterNot { it.key == key }

    /** Undo for [forget]. */
    fun restore(book: List<SavedExcuse>, saved: SavedExcuse): Result =
        if (book.any { it.key == saved.key }) Result(book) else add(book, saved)

    /** The excuse that will be torn out next, shown only once the book is full. */
    fun nextToGo(book: List<SavedExcuse>): SavedExcuse? =
        if (book.size < CAPACITY) null else book.minWithOrNull(leastRecent)

    /** Most recently used first. */
    fun ordered(book: List<SavedExcuse>): List<SavedExcuse> = book.sortedWith(leastRecent).reversed()

    /** Builds a first book from history: the custom excuses used most recently. */
    fun seed(events: List<DoorEvent>): List<SavedExcuse> = events
        .filter { it.excuseKey?.let(::isCustom) == true && !it.excuseLabel.isNullOrBlank() }
        .groupBy { it.excuseKey!! }
        .map { (key, said) ->
            SavedExcuse(key, said.maxBy { it.at }.excuseLabel!!, said.minOf { it.at }, said.maxOf { it.at }, said.size)
        }
        .sortedByDescending { it.lastUsedAt }
        .take(CAPACITY)

    private val leastRecent = compareBy<SavedExcuse>({ it.lastUsedAt }, { it.addedAt })

    private fun add(book: List<SavedExcuse>, saved: SavedExcuse): Result {
        if (book.size < CAPACITY) return Result(book + saved)
        val out = book.minWith(leastRecent)
        return Result(book - out + saved, out)
    }
}
