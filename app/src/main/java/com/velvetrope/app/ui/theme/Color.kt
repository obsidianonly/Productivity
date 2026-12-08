package com.velvetrope.app.ui.theme

import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import com.velvetrope.core.Tier

/** The palette of a nightclub door at 1 a.m. */
object Velvet {
    val Night = Color(0xFF0B0710)
    val Surface = Color(0xFF17101F)
    val Surface2 = Color(0xFF221830)
    val Outline = Color(0xFF3A2B4A)

    val VelvetDeep = Color(0xFF8E1238)
    val VelvetRed = Color(0xFFC2185B)
    val Brass = Color(0xFFE9B872)
    val BrassLight = Color(0xFFF6D9A5)
    val BrassDark = Color(0xFFA9783A)
    val NeonPink = Color(0xFFFF3D8B)
    val NeonCyan = Color(0xFF3DF2FF)

    val Text = Color(0xFFF5EFF7)
    val TextDim = Color(0xFFB9A9C6)
    val TextFaint = Color(0xFF7D6C8C)

    val Amber = Color(0xFFFFB547)
    val Danger = Color(0xFFFF4D4D)
    val Mint = Color(0xFF5CF2A6)

    val velvetBrush = Brush.linearGradient(listOf(VelvetDeep, VelvetRed))
    val brassBrush = Brush.linearGradient(listOf(BrassLight, Brass, BrassDark))
}

fun Tier.color(): Color = when (this) {
    Tier.LEGEND -> Velvet.NeonCyan
    Tier.VIP -> Velvet.Brass
    Tier.REGULAR -> Velvet.TextDim
    Tier.THIN_ICE -> Color(0xFF9FDCF5)
    Tier.BLACKLISTED -> Velvet.Danger
}

/** Metal of the membership card for each tier. */
fun Tier.cardBrush(): Brush = when (this) {
    Tier.LEGEND -> Brush.linearGradient(listOf(Color(0xFF3DF2FF), Color(0xFFB57BFF), Color(0xFFFF3D8B)))
    Tier.VIP -> Brush.linearGradient(listOf(Color(0xFFF6D9A5), Color(0xFFE9B872), Color(0xFF9C6B2F)))
    Tier.REGULAR -> Brush.linearGradient(listOf(Color(0xFF4A3D5C), Color(0xFF2B2238), Color(0xFF3E3350)))
    Tier.THIN_ICE -> Brush.linearGradient(listOf(Color(0xFFF1FBFF), Color(0xFFA9DDF2), Color(0xFF5E93B3)))
    Tier.BLACKLISTED -> Brush.linearGradient(listOf(Color(0xFF3A0A12), Color(0xFF1A0508), Color(0xFF4D0C18)))
}

/** Readable ink on top of [cardBrush]. */
fun Tier.cardInk(): Color = when (this) {
    Tier.LEGEND, Tier.VIP -> Color(0xFF1A0F05)
    Tier.THIN_ICE -> Color(0xFF0D2233)
    Tier.REGULAR, Tier.BLACKLISTED -> Velvet.Text
}
