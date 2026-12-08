package com.velvetrope.app.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val scheme = darkColorScheme(
    primary = Velvet.Brass,
    onPrimary = Velvet.Night,
    secondary = Velvet.NeonPink,
    onSecondary = Velvet.Night,
    tertiary = Velvet.NeonCyan,
    background = Velvet.Night,
    onBackground = Velvet.Text,
    surface = Velvet.Surface,
    onSurface = Velvet.Text,
    surfaceVariant = Velvet.Surface2,
    onSurfaceVariant = Velvet.TextDim,
    outline = Velvet.Outline,
    error = Velvet.Danger,
)

private val shapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(26.dp),
)

@Composable
fun VelvetTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = scheme, typography = VelvetTypography, shapes = shapes, content = content)
}
