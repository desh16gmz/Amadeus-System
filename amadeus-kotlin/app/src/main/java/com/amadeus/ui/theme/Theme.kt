package com.amadeus.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Red = Color(0xFFdc2626)
val RedLight = Color(0xFFef4444)
val RedDark = Color(0xFF991b1b)
val Background = Color(0xFF09090b)
val Surface = Color(0xFF111113)
val Card = Color(0xFF18181b)
val Border = Color(0xFF27272a)
val Foreground = Color(0xFFfafafa)
val Muted = Color(0xFF71717a)
val Primary = Color(0xFFdc2626)
val Success = Color(0xFF22c55e)
val Warning = Color(0xFFf59e0b)
val SernGreen = Color(0xFF00ff41)

private val DarkColors = darkColorScheme(
    primary = Primary,
    onPrimary = Color.White,
    secondary = RedLight,
    onSecondary = Color.White,
    background = Background,
    onBackground = Foreground,
    surface = Surface,
    onSurface = Foreground,
    surfaceVariant = Card,
    onSurfaceVariant = Muted,
    error = RedLight,
    outline = Border
)

@Composable
fun AmadeusTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkColors,
        typography = MaterialTheme.typography,
        content = content
    )
}
