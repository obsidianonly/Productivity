package com.velvetrope.app.data

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.core.graphics.drawable.toBitmap
import java.util.concurrent.ConcurrentHashMap

@Immutable
data class AppItem(val pkg: String, val label: String, val icon: ImageBitmap?)

/** Apps that show up in the launcher, with labels and icons, cached. */
class AppCatalog(private val context: Context) {
    private val pm: PackageManager get() = context.packageManager
    private val labels = ConcurrentHashMap<String, String>()
    private val icons = ConcurrentHashMap<String, ImageBitmap>()

    fun launchable(): List<AppItem> {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        return pm.queryIntentActivities(intent, 0)
            .map { it.activityInfo.packageName }
            .distinct()
            .filter { it != context.packageName }
            .map { item(it) }
            .sortedWith(compareByDescending<AppItem> { it.pkg in SUGGESTED }.thenBy { it.label.lowercase() })
    }

    fun item(pkg: String): AppItem = AppItem(pkg, label(pkg), icon(pkg))

    fun label(pkg: String): String = labels.getOrPut(pkg) {
        runCatching { pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString() }.getOrNull()
            ?: KNOWN_NAMES[pkg] ?: pkg.substringAfterLast('.').replaceFirstChar { it.uppercase() }
    }

    fun icon(pkg: String): ImageBitmap? = icons[pkg] ?: runCatching {
        pm.getApplicationIcon(pkg).toBitmap(144, 144).asImageBitmap().also { icons[pkg] = it }
    }.getOrNull()

    fun launchIntent(pkg: String): Intent? = pm.getLaunchIntentForPackage(pkg)

    companion object {
        /** Usual suspects, pre-selected during onboarding when installed. */
        val SUGGESTED = setOf(
            "com.zhiliaoapp.musically", "com.ss.android.ugc.trill", "com.instagram.android",
            "com.facebook.katana", "com.facebook.lite", "com.google.android.youtube",
            "com.twitter.android", "com.reddit.frontpage", "com.snapchat.android", "com.instagram.barcelona",
        )

        val KNOWN_NAMES = mapOf(
            "com.zhiliaoapp.musically" to "TikTok", "com.ss.android.ugc.trill" to "TikTok",
            "com.instagram.android" to "Instagram", "com.facebook.katana" to "Facebook",
            "com.google.android.youtube" to "YouTube", "com.twitter.android" to "X",
            "com.reddit.frontpage" to "Reddit", "com.snapchat.android" to "Snapchat",
            "com.instagram.barcelona" to "Threads",
        )
    }
}
