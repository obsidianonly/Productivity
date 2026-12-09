package com.velvetrope.app.data

import com.velvetrope.core.DoorCodec
import com.velvetrope.core.DoorEngine
import com.velvetrope.core.DoorMode
import com.velvetrope.core.DoorState
import com.velvetrope.core.ExcuseBook
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.updateAndGet
import kotlinx.coroutines.launch
import java.io.File
import java.time.ZoneId

/**
 * The single source of truth for the door. Edits apply instantly in memory and are written to disk
 * in the background (latest state wins). A `.bak` copy guards against a corrupt file.
 */
class DoorRepository(private val file: File, zone: ZoneId = ZoneId.systemDefault()) {
    val engine = DoorEngine(zone)

    private val backup = File(file.path + ".bak")
    private val _state = MutableStateFlow(load())
    val state: StateFlow<DoorState> = _state.asStateFlow()
    val value: DoorState get() = _state.value

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val saves = Channel<Unit>(Channel.CONFLATED)

    init {
        scope.launch { for (ignored in saves) write(_state.value) }
    }

    fun now(): Long = System.currentTimeMillis()

    /** Applies [transform] atomically and returns the new state. */
    fun edit(transform: (DoorState) -> DoorState): DoorState {
        val before = _state.value
        val after = _state.updateAndGet(transform)
        if (after != before) saves.trySend(Unit)
        return after
    }

    private fun load(): DoorState = upgrade(read(file) ?: read(backup) ?: DoorState())

    /**
     * Brings older saved states up to date: the Excuse Book is filled from history once, the
     * retired bank-safe door becomes the main door, and the card on file is the current tier.
     */
    private fun upgrade(state: DoorState): DoorState {
        var s = state
        if (!s.bookSeeded) s = s.copy(excuseBook = ExcuseBook.seed(s.events), bookSeeded = true)
        if (s.doorMode != DoorMode.MAIN) s = s.copy(doorMode = DoorMode.MAIN)
        // Start from the card the user already holds, so an upgrade doesn't stage a ceremony.
        if (s.cardTier == null) s = s.copy(cardTier = s.tier)
        return s
    }

    private fun read(f: File): DoorState? =
        runCatching { if (f.exists()) DoorCodec.decode(f.readText()) else null }.getOrNull()

    private fun write(state: DoorState) {
        runCatching {
            file.parentFile?.mkdirs()
            val tmp = File(file.path + ".tmp")
            tmp.writeText(DoorCodec.encode(state))
            if (file.exists()) file.copyTo(backup, overwrite = true)
            if (!tmp.renameTo(file)) {
                file.writeText(tmp.readText())
                tmp.delete()
            }
        }
    }
}
