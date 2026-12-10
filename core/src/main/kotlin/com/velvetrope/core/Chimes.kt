package com.velvetrope.core

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/** The door's few sounds. */
enum class Cue {
    /** The rope's brass clasp coming off the post. */
    UNHOOK,

    /** Two rising notes: well done. */
    WALK_AWAY,

    /** A falling double knock: not tonight. */
    DENIED,

    /** A short fanfare for goals and promotions. */
    FANFARE,
}

/**
 * Builds each [Cue] from sine waves, so no audio files ship with the app.
 * Notes sit above 170 Hz with strong overtones, so even a small phone speaker carries them.
 */
object Chimes {
    const val RATE = 44_100

    /** Peak level, as a share of full scale. Kept gentle: these play over other apps. */
    const val LOUDNESS = 0.42

    private class Note(
        val start: Double,
        val length: Double,
        val freq: Double,
        val amp: Double = 1.0,
        /** How fast it dies away, per second. */
        val decay: Double = 6.0,
        /** Overtones as (frequency ratio, level). */
        val partials: List<Pair<Double, Double>> = listOf(1.0 to 1.0, 2.0 to 0.22, 3.0 to 0.08),
    )

    private val BRASS = listOf(1.0 to 1.0, 2.76 to 0.5, 5.4 to 0.22)
    private val KNOCK = listOf(1.0 to 1.0, 2.0 to 0.8, 3.0 to 0.5, 4.0 to 0.2)

    private fun score(cue: Cue): List<Note> = when (cue) {
        Cue.UNHOOK -> listOf(
            Note(0.0, 0.22, 1318.5, decay = 22.0, partials = BRASS),
            Note(0.07, 0.32, 987.8, amp = 0.7, decay = 14.0, partials = BRASS),
        )
        Cue.WALK_AWAY -> listOf(
            Note(0.0, 0.32, 659.3, decay = 7.0),
            Note(0.12, 0.6, 987.8, decay = 5.0),
        )
        Cue.DENIED -> listOf(
            Note(0.0, 0.18, 233.1, decay = 18.0, partials = KNOCK),
            Note(0.16, 0.26, 174.6, decay = 14.0, partials = KNOCK),
        )
        Cue.FANFARE -> listOf(523.3, 659.3, 784.0).mapIndexed { i, f -> Note(i * 0.09, 0.3, f, amp = 0.8, decay = 8.0) } +
            Note(0.27, 0.95, 1046.5, decay = 3.5)
    }

    /** 16-bit mono samples at [RATE], peaking at [LOUDNESS] and silent at both ends. */
    fun render(cue: Cue): ShortArray {
        val notes = score(cue)
        val length = notes.maxOf { ((it.start + it.length) * RATE).toInt() } + RATE / 50
        val mix = DoubleArray(length)
        for (note in notes) add(mix, note)
        val peak = mix.maxOf { abs(it) }.coerceAtLeast(1e-9)
        val gain = LOUDNESS * Short.MAX_VALUE / peak
        return ShortArray(length) { (mix[it] * gain).roundToInt().toShort() }
    }

    private fun add(mix: DoubleArray, note: Note) {
        val from = (note.start * RATE).toInt()
        val count = (note.length * RATE).toInt()
        val attack = RATE * 0.004
        val release = RATE * 0.02
        for (k in 0 until count) {
            val t = k.toDouble() / RATE
            // A 4 ms rise and a 20 ms fade keep every note free of clicks.
            val edge = min(1.0, min(k / attack, (count - 1 - k) / release))
            val env = exp(-note.decay * t) * edge
            var v = 0.0
            for ((ratio, level) in note.partials) v += level * sin(2 * PI * note.freq * ratio * t)
            mix[from + k] += note.amp * env * v
        }
    }
}
