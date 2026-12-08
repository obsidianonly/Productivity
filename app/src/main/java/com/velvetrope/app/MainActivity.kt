package com.velvetrope.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.app.ui.theme.VelvetTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent { VelvetTheme { Placeholder() } }
    }
}

@Composable
fun Placeholder() {
    Box(Modifier.fillMaxSize().background(Velvet.Night), contentAlignment = Alignment.Center) {
        Text("VELVET ROPE", style = MaterialTheme.typography.displayMedium, color = Velvet.NeonPink)
    }
}
