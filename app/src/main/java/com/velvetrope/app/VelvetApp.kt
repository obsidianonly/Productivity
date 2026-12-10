package com.velvetrope.app

import android.app.Application
import android.content.Context
import com.velvetrope.app.data.AppCatalog
import com.velvetrope.app.data.DoorRepository
import com.velvetrope.app.guard.Notifier
import com.velvetrope.app.guard.UsageReader
import java.io.File

class VelvetApp : Application() {
    lateinit var door: DoorRepository
        private set
    lateinit var catalog: AppCatalog
        private set
    lateinit var usage: UsageReader
        private set

    override fun onCreate() {
        super.onCreate()
        door = DoorRepository(File(filesDir, "door.json"))
        catalog = AppCatalog(this)
        usage = UsageReader(this)
        Notifier.createChannels(this)
    }
}

val Context.velvet: VelvetApp get() = applicationContext as VelvetApp
