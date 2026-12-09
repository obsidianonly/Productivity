package com.velvetrope.app.ui.guests

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.velvetrope.app.data.AppItem
import com.velvetrope.app.ui.components.AppRow
import com.velvetrope.app.ui.components.PillButton
import com.velvetrope.app.ui.components.SpotlightBackdrop
import com.velvetrope.app.ui.components.TopBar
import com.velvetrope.app.ui.theme.Velvet

@Composable
fun GuestListScreen(
    apps: List<AppItem>,
    guestList: Set<String>,
    onToggle: (String) -> Unit,
    onBack: () -> Unit,
) {
    SpotlightBackdrop(curtains = false) {
        Column(Modifier.fillMaxSize().systemBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp)) {
            TopBar("Guest list", onBack)
            Spacer(Modifier.height(8.dp))
            Text(
                "Ticked apps need a reason to open. Untick to let them walk straight in.",
                style = MaterialTheme.typography.bodyMedium,
                color = Velvet.TextDim,
            )
            Spacer(Modifier.height(12.dp))
            LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                items(apps, key = { it.pkg }) { app ->
                    val checked = app.pkg in guestList
                    AppRow(app.label, app.icon, checked, onToggle = { onToggle(app.pkg) })
                }
            }
        }
    }
}
