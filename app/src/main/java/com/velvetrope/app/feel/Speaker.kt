package com.velvetrope.app.feel

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import com.velvetrope.core.Chimes
import com.velvetrope.core.Cue
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/** Plays the door's sounds, one at a time, off the main thread. Silent unless the ringer is on. */
object Speaker {
    private val worker = Executors.newSingleThreadExecutor()
    private val cache = ConcurrentHashMap<Cue, ShortArray>()

    fun play(context: Context, cue: Cue) {
        val audio = context.getSystemService(AudioManager::class.java) ?: return
        if (audio.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
        worker.execute {
            runCatching {
                val pcm = cache.getOrPut(cue) { Chimes.render(cue) }
                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build(),
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(Chimes.RATE)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build(),
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()
                try {
                    track.write(pcm, 0, pcm.size)
                    track.play()
                    Thread.sleep(pcm.size * 1000L / Chimes.RATE + 80)
                } finally {
                    track.release()
                }
            }
        }
    }
}
