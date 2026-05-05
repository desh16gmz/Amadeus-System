package com.amadeus

import android.app.Application
import com.amadeus.data.AIClient
import com.amadeus.data.AmadeusStorage

class AmadeusApp : Application() {
    lateinit var storage: AmadeusStorage
    lateinit var aiClient: AIClient

    override fun onCreate() {
        super.onCreate()
        storage = AmadeusStorage(this)
        aiClient = AIClient()
    }
}
