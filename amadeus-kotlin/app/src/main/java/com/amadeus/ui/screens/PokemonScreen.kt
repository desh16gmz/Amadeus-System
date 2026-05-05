package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.amadeus.data.*
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun PokemonScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    val p = state.pokemon
    var showUnlock by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier.fillMaxSize().background(Background).verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Pokemon Companion", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold)

        if (p == null || !p.unlocked) {
            Box(modifier = Modifier.fillMaxWidth().padding(vertical = 40.dp), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("🥚", fontSize = 64.sp)
                    Text("No companion yet", color = Foreground, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Text("A Pokemon companion witnesses your missions and\ngrows stronger as you complete tasks.", color = Muted, fontSize = 13.sp)
                    Button(onClick = { showUnlock = true }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) {
                        Text("Unlock Companion")
                    }
                    // Debug unlock
                    TextButton(onClick = { vm.unlockPokemon("pikachu", "Kurisu") }) {
                        Text("DEBUG: Unlock Pikachu", color = Muted, fontSize: 11.sp)
                    }
                }
            }
        } else {
            val meta = SPECIES_META[p.species]!!
            val stage = p.evolutionStage
            val speciesColor = Color(meta.color)

            // Portrait
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = speciesColor.copy(alpha = 0.1f)),
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, speciesColor.copy(alpha = 0.4f))
            ) {
                Column(
                    modifier = Modifier.padding(20.dp).fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(meta.emoji[stage], fontSize = 72.sp)
                    Text(p.nickname, color = speciesColor, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    Text("${meta.evolutions[stage]} · Lv ${p.level} · ${meta.element}", color = Muted, fontSize = 13.sp)
                    Text(p.mood.replaceFirstChar { it.uppercase() }, color = when(p.mood) {
                        "excited" -> Color(0xFFfbbf24); "happy" -> Success; "sad" -> Primary; "sleeping" -> Color(0xFF6366f1); else -> Muted
                    }, fontSize: 14.sp, fontWeight = FontWeight.Medium)
                }
            }

            // XP Bar
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Border)) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row { Text("XP", color = Muted, fontSize = 12.sp, modifier = Modifier.weight(1f)); Text("${p.xp} / ${p.xpToNext}", color = Muted, fontSize: 11.sp) }
                    LinearProgressIndicator(progress = { (p.xp.toFloat() / p.xpToNext).coerceIn(0f, 1f) }, modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)), color = speciesColor, trackColor = speciesColor.copy(alpha = 0.2f))
                }
            }

            // Stats
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Border)) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Vitals", color = Muted, fontSize: 12.sp, fontWeight = FontWeight.SemiBold)
                    StatBar("Hunger", p.hunger, Color(0xFFf59e0b))
                    StatBar("Affection", p.affection, Color(0xFFec4899))
                    StatBar("Energy", p.energy, Color(0xFF6366f1))
                }
            }

            // Actions
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(onClick = { vm.feedPokemon() }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFf59e0b))) {
                    Text("🍖 Feed", color = Color.Black)
                }
                Button(onClick = { vm.petPokemon() }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFec4899))) {
                    Text("✋ Pet", color = Color.White)
                }
            }

            // Info
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Border)) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Companion Stats", color = Muted, fontSize: 12.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                        EconStat("Pets", "${p.totalPets}", Color(0xFFec4899))
                        EconStat("Missions", "${p.totalMissionsWitnessed}", Warning)
                    }
                }
            }
        }
    }

    if (showUnlock) {
        UnlockPokemonDialog(onDismiss = { showUnlock = false }, onUnlock = { species, nickname ->
            vm.unlockPokemon(species, nickname); showUnlock = false
        })
    }
}

@Composable
fun StatBar(label: String, value: Int, color: Color) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row { Text(label, color = Muted, fontSize = 12.sp, modifier = Modifier.weight(1f)); Text("$value%", color = color, fontSize: 11.sp) }
        LinearProgressIndicator(progress = { value / 100f }, modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)), color = color, trackColor = color.copy(alpha = 0.2f))
    }
}

@Composable
fun UnlockPokemonDialog(onDismiss: () -> Unit, onUnlock: (String, String) -> Unit) {
    var species by remember { mutableStateOf("pikachu") }
    var nickname by remember { mutableStateOf("") }
    val speciesList = listOf("pikachu" to "⚡ Pikachu", "bulbasaur" to "🌿 Bulbasaur", "charmander" to "🔥 Charmander", "squirtle" to "💧 Squirtle")

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Card,
        title = { Text("Choose Companion", color = Foreground, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                speciesList.forEach { (s, label) ->
                    Row(
                        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).background(if (species == s) Primary.copy(alpha = 0.15f) else Color.Transparent)
                            .clickable { species = s }.padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(label, color = if (species == s) Primary else Foreground, modifier = Modifier.weight(1f))
                        if (species == s) Icon(Icons.Default.Check, contentDescription = null, tint = Primary, modifier = Modifier.size(16.dp))
                    }
                }
                OutlinedTextField(value = nickname, onValueChange = { nickname = it }, label = { Text("Nickname") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors(), placeholder = { Text(SPECIES_META[species]?.evolutions?.first() ?: species) })
            }
        },
        confirmButton = {
            Button(onClick = { onUnlock(species, nickname.ifBlank { SPECIES_META[species]?.evolutions?.first() ?: species }) }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) {
                Text("Choose")
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = Muted) } }
    )
}
