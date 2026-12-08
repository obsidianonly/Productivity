package com.velvetrope.app.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.velvetrope.app.R

/** Condensed poster caps for signs, numbers and headlines. */
val Anton = FontFamily(Font(R.font.anton_regular))

/** Friendly body face. One variable font file; each weight sets the weight axis. */
val DmSans = FontFamily(
    Font(R.font.dm_sans, FontWeight.Normal),
    Font(R.font.dm_sans, FontWeight.Medium),
    Font(R.font.dm_sans, FontWeight.SemiBold),
    Font(R.font.dm_sans, FontWeight.Bold),
    Font(R.font.dm_sans, FontWeight.ExtraBold),
)

val VelvetTypography = Typography(
    displayLarge = TextStyle(fontFamily = Anton, fontSize = 64.sp, lineHeight = 64.sp, letterSpacing = 0.02.em),
    displayMedium = TextStyle(fontFamily = Anton, fontSize = 44.sp, lineHeight = 46.sp, letterSpacing = 0.02.em),
    displaySmall = TextStyle(fontFamily = Anton, fontSize = 34.sp, lineHeight = 38.sp, letterSpacing = 0.02.em),
    headlineMedium = TextStyle(fontFamily = Anton, fontSize = 26.sp, lineHeight = 30.sp, letterSpacing = 0.03.em),
    headlineSmall = TextStyle(fontFamily = Anton, fontSize = 21.sp, lineHeight = 26.sp, letterSpacing = 0.04.em),
    titleLarge = TextStyle(fontFamily = DmSans, fontWeight = FontWeight.Bold, fontSize = 20.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontFamily = DmSans, fontWeight = FontWeight.Bold, fontSize = 16.sp, lineHeight = 22.sp),
    titleSmall = TextStyle(fontFamily = DmSans, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, lineHeight = 20.sp),
    bodyLarge = TextStyle(fontFamily = DmSans, fontSize = 17.sp, lineHeight = 25.sp),
    bodyMedium = TextStyle(fontFamily = DmSans, fontSize = 15.sp, lineHeight = 21.sp),
    bodySmall = TextStyle(fontFamily = DmSans, fontSize = 13.sp, lineHeight = 18.sp),
    labelLarge = TextStyle(fontFamily = DmSans, fontWeight = FontWeight.Bold, fontSize = 15.sp, lineHeight = 20.sp, letterSpacing = 0.02.em),
    labelMedium = TextStyle(fontFamily = DmSans, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, lineHeight = 16.sp, letterSpacing = 0.08.em),
    labelSmall = TextStyle(fontFamily = DmSans, fontWeight = FontWeight.Bold, fontSize = 11.sp, lineHeight = 14.sp, letterSpacing = 0.14.em),
)
