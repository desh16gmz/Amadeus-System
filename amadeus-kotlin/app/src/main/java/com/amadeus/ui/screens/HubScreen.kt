package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import com.amadeus.data.*
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun HubScreen(vm: AmadeusViewModel, nav: NavHostController) {
    val state by vm.state.collectAsState()
    val isSern = state.settings.sernMode

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(if (isSern) Color(0xFF001100) else Background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Hub", color = if (isSern) SernGreen else Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                Switch(
                    checked = isSern,
                    onCheckedChange = { vm.updateSettings(state.settings.copy(sernMode = it)) },
                    colors = SwitchDefaults.colors(checkedThumbColor = SernGreen, checkedTrackColor = SernGreen.copy(alpha = 0.3f))
                )
                Spacer(Modifier.width(6.dp))
                Text("SERN", color = if (isSern) SernGreen else Muted, fontSize = 11.sp)
            }
        }

        // Worldline widget
        item {
            Card(
                modifier = Modifier.fillMaxWidth().clickable { nav.navigate("worldline") },
                colors = CardDefaults.cardColors(containerColor = if (isSern) Color(0xFF001a00) else Color(0xFF1c1505)),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, Warning.copy(alpha = 0.4f))
            ) {
                Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Worldline Divergence", color = Warning, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        Text(String.format("%.6f%%", state.worldline.divergence), color = Warning, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        Text("Target: 1.048596% (Steins;Gate)", color = Muted, fontSize = 11.sp)
                    }
                    Text(state.worldline.label, color = Warning, fontSize = 32.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        // Pokemon widget
        item {
            val p = state.pokemon
            Card(
                modifier = Modifier.fillMaxWidth().clickable { nav.navigate("pokemon") },
                colors = CardDefaults.cardColors(containerColor = Card),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, Border)
            ) {
                Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Companion", color = Muted, fontSize = 11.sp)
                        if (p == null || !p.unlocked) {
                            Text("No companion yet", color = Foreground, fontSize = 15.sp)
                            Text("Tap to unlock a Pokemon partner", color = Muted, fontSize: 12.sp)
                        } else {
                            val meta = SPECIES_META[p.species]
                            Text("${p.nickname} the ${meta?.evolutions?.getOrNull(p.evolutionStage) ?: p.species}", color = Foreground, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                            Text("Lv ${p.level} · ${p.mood.replaceFirstChar { it.uppercase() }} · ${p.hunger}% hunger", color = Muted, fontSize = 11.sp)
                        }
                    }
                    Text(SPECIES_META[p?.species]?.emoji?.getOrNull(p?.evolutionStage ?: 0) ?: "🥚", fontSize = 32.sp)
                }
            }
        }

        // Module grid
        item { Text("Modules", color = Muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }

        item {
            val modules = listOf(
                Triple("pokemon", Icons.Default.Pets, "Pokemon"),
                Triple("worldline", Icons.Default.Timeline, "Worldline"),
                Triple("finance", Icons.Default.AccountBalanceWallet, "Finance"),
                Triple("store", Icons.Default.Store, "Store"),
                Triple("settings", Icons.Default.Settings, "Settings")
            )
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                modules.chunked(2).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        row.forEach { (route, icon, label) ->
                            ModuleCard(icon = icon, label = label, onClick = { nav.navigate(route) }, modifier = Modifier.weight(1f), isSern = isSern)
                        }
                        if (row.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
        }

        // SERN message
        if (isSern) {
            item {
                Text(
                    "SERN NETWORK ACTIVE\nEl Psy Kongroo.\nAll timelines converge here.",
                    color = SernGreen,
                    fontSize = 11.sp,
                    fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

@Composable
fun ModuleCard(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, isSern: Boolean = false) {
    Card(
        modifier = modifier.clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = if (isSern) Color(0xFF001a00) else Card),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, if (isSern) SernGreen.copy(alpha = 0.3f) else Border)
    ) {
        Column(
            modifier = Modifier.padding(14.dp).fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(icon, contentDescription = label, tint = if (isSern) SernGreen else Primary, modifier = Modifier.size(24.dp))
            Text(label, color = if (isSern) SernGreen else Foreground, fontSize = 12.sp, fontWeight = FontWeight.Medium)
        }
    }
}
