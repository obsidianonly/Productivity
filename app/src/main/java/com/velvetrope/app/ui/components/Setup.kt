package com.velvetrope.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.velvetrope.app.ui.PermissionKind
import com.velvetrope.app.ui.PermissionStatus
import com.velvetrope.app.ui.theme.Anton
import com.velvetrope.app.ui.theme.Velvet
import com.velvetrope.core.DoorMode

/** Screen header with a back arrow. */
@Composable
fun TopBar(title: String, onBack: () -> Unit, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(Velvet.Surface2)
                .border(1.dp, Velvet.Outline, CircleShape)
                .clickable(onClick = onBack),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Velvet.Text, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.width(14.dp))
        Text(title.uppercase(), fontFamily = Anton, fontSize = 26.sp, letterSpacing = 1.sp, color = Velvet.Text)
    }
}

/** Small rounded action, used inside rows. */
@Composable
fun PillButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, color: Color = Velvet.Brass, filled: Boolean = true) {
    val shape = RoundedCornerShape(50)
    Text(
        text,
        style = MaterialTheme.typography.labelLarge,
        color = if (filled) Velvet.Night else color,
        fontWeight = FontWeight.Bold,
        modifier = modifier
            .clip(shape)
            .then(if (filled) Modifier.background(color) else Modifier.border(1.5.dp, color, shape))
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 9.dp),
    )
}

/** One of the two ways the door can work. */
@Composable
fun DoorModeCard(
    mode: DoorMode,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val shape = RoundedCornerShape(22.dp)
    val (title, badge, body) = when (mode) {
        DoorMode.MAIN -> Triple(
            "Main door",
            "RECOMMENDED",
            "The bouncer steps in the moment a guarded app opens. Uses “Display over other apps”.",
        )
        DoorMode.BANK_SAFE -> Triple(
            "Bank-safe door",
            "FOR BANKING APPS",
            "No overlay, so banking apps that block overlays keep working. Open guarded apps from their door icons; sneaking in costs trust.",
        )
    }
    Row(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(
                if (selected) Brush.linearGradient(listOf(Velvet.VelvetDeep.copy(alpha = 0.9f), Velvet.Surface2))
                else Brush.linearGradient(listOf(Velvet.Surface2, Velvet.Surface)),
            )
            .border(if (selected) 2.dp else 1.dp, if (selected) Velvet.Brass else Velvet.Outline, shape)
            .clickable(onClick = onClick)
            .padding(18.dp),
    ) {
        RadioDot(selected, Modifier.padding(top = 3.dp))
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = Velvet.Text, fontWeight = FontWeight.Bold)
                Spacer(Modifier.width(8.dp))
                Text(
                    badge,
                    style = MaterialTheme.typography.labelSmall,
                    color = if (mode == DoorMode.MAIN) Velvet.Night else Velvet.NeonCyan,
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .then(
                            if (mode == DoorMode.MAIN) Modifier.background(Velvet.Brass)
                            else Modifier.border(1.dp, Velvet.NeonCyan, RoundedCornerShape(6.dp)),
                        )
                        .padding(horizontal = 6.dp, vertical = 2.dp),
                )
            }
            Spacer(Modifier.height(4.dp))
            Text(body, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        }
    }
}

@Composable
fun RadioDot(selected: Boolean, modifier: Modifier = Modifier) {
    Box(
        modifier
            .size(22.dp)
            .clip(CircleShape)
            .border(2.dp, if (selected) Velvet.Brass else Velvet.TextFaint, CircleShape)
            .padding(5.dp),
    ) {
        if (selected) Box(Modifier.size(12.dp).clip(CircleShape).background(Velvet.Brass))
    }
}

@Composable
fun CheckBox(checked: Boolean, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(7.dp)
    Box(
        modifier
            .size(24.dp)
            .clip(shape)
            .then(if (checked) Modifier.background(Velvet.brassBrush) else Modifier.border(2.dp, Velvet.TextFaint, shape)),
        contentAlignment = Alignment.Center,
    ) {
        if (checked) Icon(Icons.Default.Check, contentDescription = null, tint = Velvet.Night, modifier = Modifier.size(18.dp))
    }
}

/** What the door needs, with a button next to each missing piece. */
@Composable
fun PermissionChecklist(perms: PermissionStatus, mode: DoorMode, onGrant: (PermissionKind) -> Unit, modifier: Modifier = Modifier) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(14.dp)) {
        PermissionRow(
            ok = perms.usage,
            title = "Usage access",
            body = "Lets the bouncer see which app just opened. Required. Nothing leaves your phone.",
            action = "Allow",
            onClick = { onGrant(PermissionKind.USAGE) },
        )
        if (mode == DoorMode.MAIN) {
            PermissionRow(
                ok = perms.overlay,
                title = "Display over other apps",
                body = "Lets the bouncer step in front of the app. Required for the main door.",
                action = "Allow",
                onClick = { onGrant(PermissionKind.OVERLAY) },
            )
        } else {
            PermissionRow(
                ok = !perms.overlay,
                title = "Display over other apps: off",
                body = if (perms.overlay) "Turn this OFF. Some banking apps refuse to open while any app has it." else "Off, as it should be. Banking apps stay happy.",
                action = "Turn off",
                onClick = { onGrant(PermissionKind.OVERLAY) },
            )
        }
        PermissionRow(
            ok = perms.notifications,
            title = "Notifications",
            body = "For “time's up” and “caught you sneaking in”.",
            action = "Allow",
            onClick = { onGrant(PermissionKind.NOTIFICATIONS) },
        )
        PermissionRow(
            ok = perms.battery,
            title = "Unrestricted battery",
            body = "Keeps the bouncer awake. On Samsung, also add Velvet Rope to “Never sleeping apps”.",
            action = "Allow",
            onClick = { onGrant(PermissionKind.BATTERY) },
            optional = true,
        )
    }
}

@Composable
private fun PermissionRow(ok: Boolean, title: String, body: String, action: String, onClick: () -> Unit, optional: Boolean = false) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier
                .size(28.dp)
                .clip(CircleShape)
                .background(if (ok) Velvet.Mint.copy(alpha = 0.16f) else if (optional) Velvet.Amber.copy(alpha = 0.14f) else Velvet.Danger.copy(alpha = 0.16f)),
            contentAlignment = Alignment.Center,
        ) {
            if (ok) Icon(Icons.Default.Check, contentDescription = null, tint = Velvet.Mint, modifier = Modifier.size(16.dp))
            else Box(Modifier.size(8.dp).clip(CircleShape).background(if (optional) Velvet.Amber else Velvet.Danger))
        }
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall, color = Velvet.Text, fontWeight = FontWeight.SemiBold)
            Text(body, style = MaterialTheme.typography.bodySmall, color = Velvet.TextDim)
        }
        if (!ok) {
            Spacer(Modifier.width(10.dp))
            PillButton(action, onClick = onClick, color = if (optional) Velvet.Amber else Velvet.Brass)
        }
    }
}

/** A row in the guest list picker. */
@Composable
fun AppRow(
    label: String,
    icon: ImageBitmap?,
    checked: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(if (checked) Velvet.VelvetDeep.copy(alpha = 0.28f) else Color.Transparent)
            .clickable(onClick = onToggle)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AppIcon(icon, label, 40.dp)
        Spacer(Modifier.width(14.dp))
        Text(label, style = MaterialTheme.typography.bodyLarge, color = Velvet.Text, modifier = Modifier.weight(1f), maxLines = 1)
        if (trailing != null) {
            trailing()
            Spacer(Modifier.width(10.dp))
        }
        CheckBox(checked)
    }
}
