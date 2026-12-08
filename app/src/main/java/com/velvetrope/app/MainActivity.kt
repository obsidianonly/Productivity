package com.velvetrope.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.FileProvider
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.velvetrope.app.data.AppCatalog
import com.velvetrope.app.data.AppItem
import com.velvetrope.app.guard.DoorShortcuts
import com.velvetrope.app.guard.GuardService
import com.velvetrope.app.guard.Permissions
import com.velvetrope.app.ui.PermissionKind
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.guests.GuestListScreen
import com.velvetrope.app.ui.home.HomeScreen
import com.velvetrope.app.ui.home.TodayStats
import com.velvetrope.app.ui.onboarding.OnboardingFlow
import com.velvetrope.app.ui.settings.SettingsScreen
import com.velvetrope.app.ui.theme.VelvetTheme
import com.velvetrope.app.ui.wrapped.WrappedScreen
import com.velvetrope.core.LineBook
import com.velvetrope.core.LineVars
import com.velvetrope.core.Situation
import com.velvetrope.core.WeeklyWrap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.random.Random

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent { VelvetTheme { VelvetRoot(velvet) } }
    }
}

private enum class Screen { HOME, GUESTS, SETTINGS, WRAPPED }

@Composable
private fun VelvetRoot(app: VelvetApp) {
    val context = LocalContext.current
    val repo = app.door
    val state by repo.state.collectAsStateWithLifecycle()
    var perms by remember { mutableStateOf(PermissionStatus.check(context)) }
    var apps by remember { mutableStateOf<List<AppItem>>(emptyList()) }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }

    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        perms = PermissionStatus.check(context)
        now = System.currentTimeMillis()
        if (repo.value.onboarded) GuardService.start(context)
    }
    LaunchedEffect(Unit) {
        apps = withContext(Dispatchers.IO) { app.catalog.launchable() }
        if (!repo.value.onboarded && repo.value.guestList.isEmpty()) {
            val suggested = apps.map { it.pkg }.filter { it in AppCatalog.SUGGESTED }.toSet()
            repo.edit { it.copy(guestList = suggested) }
        }
    }

    val askNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        perms = PermissionStatus.check(context)
    }
    val grant: (PermissionKind) -> Unit = { kind ->
        when (kind) {
            PermissionKind.USAGE -> Permissions.open(context, Permissions.usageAccessIntent(context))
            PermissionKind.OVERLAY -> Permissions.open(context, Permissions.overlayIntent(context))
            PermissionKind.BATTERY -> Permissions.open(context, Permissions.batteryIntent(context))
            PermissionKind.NOTIFICATIONS ->
                if (Build.VERSION.SDK_INT >= 33 && !perms.notifications) {
                    askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    Permissions.open(context, Permissions.notificationSettingsIntent(context))
                }
        }
    }
    val toggleApp: (String) -> Unit = { pkg ->
        repo.edit { s -> s.copy(guestList = if (pkg in s.guestList) s.guestList - pkg else s.guestList + pkg) }
    }

    if (!state.onboarded) {
        var page by rememberSaveable { mutableIntStateOf(0) }
        BackHandler(enabled = page > 0) { page-- }
        OnboardingFlow(
            page = page,
            onPage = { page = it },
            persona = state.persona,
            onPersona = { p -> repo.edit { it.copy(persona = p) } },
            apps = apps,
            guestList = state.guestList,
            onToggleApp = toggleApp,
            doorMode = state.doorMode,
            onDoorMode = { m -> repo.edit { it.copy(doorMode = m) } },
            perms = perms,
            onGrant = grant,
            onFinish = {
                repo.edit { it.copy(onboarded = true) }
                GuardService.start(context)
            },
        )
        return
    }

    var screen by rememberSaveable { mutableStateOf(Screen.HOME) }
    BackHandler(enabled = screen != Screen.HOME) { screen = Screen.HOME }
    val timeFormat = remember { DateFormat.getTimeFormat(context) }
    val catalog = app.catalog

    AnimatedContent(
        targetState = screen,
        transitionSpec = { fadeIn(tween(220)) togetherWith fadeOut(tween(160)) },
        label = "screen",
    ) { current ->
        when (current) {
            Screen.HOME -> {
                val greeting = remember(state.persona, state.tier) {
                    LineBook.pick(state.persona, Situation.HOME_GREETING, LineVars(tier = state.tier.label), Random.Default).text
                }
                val wrap = remember(state, now) { WeeklyWrap.compute(state, now, state.persona) }
                HomeScreen(
                    state = state,
                    perms = perms,
                    greeting = greeting,
                    today = remember(state, now) { TodayStats.of(repo.engine, state, now) },
                    wrap = wrap,
                    appLabel = catalog::label,
                    appIcon = catalog::icon,
                    formatTime = { timeFormat.format(Date(it)) },
                    onWrapped = { now = System.currentTimeMillis(); screen = Screen.WRAPPED },
                    onGuests = { screen = Screen.GUESTS },
                    onSettings = { screen = Screen.SETTINGS },
                    onFix = grant,
                )
            }
            Screen.GUESTS -> GuestListScreen(
                apps = apps,
                guestList = state.guestList,
                doorMode = state.doorMode,
                canPinDoors = remember { DoorShortcuts.supported(context) },
                onToggle = toggleApp,
                onPinDoor = { item ->
                    if (!DoorShortcuts.pin(context, item.pkg, item.label)) {
                        Toast.makeText(context, "Your launcher didn't accept the door icon.", Toast.LENGTH_SHORT).show()
                    }
                },
                onBack = { screen = Screen.HOME },
            )
            Screen.SETTINGS -> SettingsScreen(
                state = state,
                perms = perms,
                version = BuildConfig.VERSION_NAME,
                onBack = { screen = Screen.HOME },
                onPersona = { p -> repo.edit { it.copy(persona = p) } },
                onDoorMode = { m -> repo.edit { it.copy(doorMode = m) } },
                onGrant = grant,
                onGuests = { screen = Screen.GUESTS },
            )
            Screen.WRAPPED -> {
                val wrap = remember(state, now) { WeeklyWrap.compute(state, now, state.persona) }
                val range = remember(wrap) {
                    val f = SimpleDateFormat("MMM d", Locale.US)
                    f.format(Date(wrap.from)) + " – " + f.format(Date(wrap.to))
                }
                WrappedScreen(
                    wrap = wrap,
                    persona = state.persona,
                    busiestLabel = wrap.busiestApp?.let(catalog::label),
                    dateRange = range,
                    onBack = { screen = Screen.HOME },
                    onShare = { shareImage(context, it) },
                )
            }
        }
    }
}

private fun shareImage(context: Context, image: ImageBitmap) {
    runCatching {
        val dir = File(context.cacheDir, "shared").apply { mkdirs() }
        val file = File(dir, "excuse-wrapped.png")
        file.outputStream().use { image.asAndroidBitmap().compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        val uri = FileProvider.getUriForFile(context, context.packageName + ".files", file)
        val send = Intent(Intent.ACTION_SEND)
            .setType("image/png")
            .putExtra(Intent.EXTRA_STREAM, uri)
            .putExtra(Intent.EXTRA_TEXT, "My week at the door. #ExcuseWrapped")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        context.startActivity(Intent.createChooser(send, "Share your Excuse Wrapped"))
    }.onFailure {
        Toast.makeText(context, "Couldn't share the poster.", Toast.LENGTH_SHORT).show()
    }
}
