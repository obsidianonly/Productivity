package com.velvetrope.core

import kotlinx.serialization.json.Json

/** Turns [DoorState] into JSON and back. Unknown keys are ignored so old apps can read newer files. */
object DoorCodec {
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    fun encode(state: DoorState): String = json.encodeToString(DoorState.serializer(), state)

    /** null when [text] is empty or not a valid state. */
    fun decode(text: String): DoorState? =
        if (text.isBlank()) null else runCatching { json.decodeFromString(DoorState.serializer(), text) }.getOrNull()
}
