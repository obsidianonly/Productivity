package com.velvetrope.app

import android.app.Application
import android.content.Context
import com.velvetrope.app.data.AppCatalog
import com.velvetrope.app.data.DoorRepository
import com.velvetrope.app.guard.Notifier
import java.io.File

class VelvetApp : Application() {
    lateinit var door: DoorRepository
        private set
    lateinit var catalog: AppCatalog
        private set

    override fun onCreate() {
        super.onCreate()
        door = DoorRepository(File(filesDir, "door.json"))
        catalog = AppCatalog(this)
        Notifier.createChannels(this)
    }
}

val Context.velvet: VelvetApp get() = applicationContext as VelvetApp
