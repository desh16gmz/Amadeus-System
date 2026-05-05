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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.amadeus.data.*
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun SettingsScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    var userName by remember { mutableStateOf(state.settings.userName) }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(Background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item { Text("Settings", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold) }

        item {
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Border)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Your Name", color = Muted, fontSize: 12.sp)
                    OutlinedTextField(
                        value = userName,
                        onValueChange = { userName = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Name (Desh)") },
                        colors = outlinedFieldColors()
                    )
                    Button(
                        onClick = { vm.updateSettings(state.settings.copy(userName = userName)) },
                        colors = ButtonDefaults.buttonColors(containerColor = Primary)
                    ) { Text("Save") }
                }
            }
        }

        item { Text("AI Providers", color = Muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }

        items(count = state.settings.providers.size) { i ->
            val provider = state.settings.providers[i]
            ProviderCard(provider = provider, isActive = provider.id == state.settings.activeProvider,
                onSave = { key -> vm.updateProvider(provider.id, key) })
        }

        item {
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Border)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Active Provider", color = Muted, fontSize: 12.sp)
                    state.settings.providers.filter { it.apiKey.isNotBlank() }.forEach { p ->
                        Row(
                            modifier = Modifier.fillMaxWidth().clickable { vm.updateSettings(state.settings.copy(activeProvider = p.id)) }.padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(selected = p.id == state.settings.activeProvider, onClick = { vm.updateSettings(state.settings.copy(activeProvider = p.id)) }, colors = RadioButtonDefaults.colors(selectedColor = Primary))
                            Spacer(Modifier.width(8.dp))
                            Text(p.name, color = Foreground)
                            Spacer(Modifier.weight(1f))
                            Text(p.model, color = Muted, fontSize: 11.sp)
                        }
                    }
                    if (state.settings.providers.none { it.apiKey.isNotBlank() }) {
                        Text("Add at least one API key above to enable chat.", color = Muted, fontSize: 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
fun ProviderCard(provider: AIProvider, isActive: Boolean, onSave: (String) -> Unit) {
    var key by remember(provider.id) { mutableStateOf(provider.apiKey) }
    var showKey by remember { mutableStateOf(false) }

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Card),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, if (isActive && provider.apiKey.isNotBlank()) Primary.copy(alpha = 0.5f) else Border)
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(provider.name, color = Foreground, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                if (isActive && provider.apiKey.isNotBlank()) {
                    TaskPill("ACTIVE", Primary)
                }
            }
            Text(provider.model, color = Muted, fontSize: 11.sp)
            OutlinedTextField(
                value = key,
                onValueChange = { key = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("API Key") },
                colors = outlinedFieldColors(),
                visualTransformation = if (showKey) VisualTransformation.None else PasswordVisualTransformation(),
                trailingIcon = {
                    IconButton(onClick = { showKey = !showKey }) {
                        Icon(if (showKey) Icons.Default.VisibilityOff else Icons.Default.Visibility, contentDescription = null, tint = Muted)
                    }
                },
                singleLine = true
            )
            Button(onClick = { onSave(key) }, colors = ButtonDefaults.buttonColors(containerColor = if (provider.apiKey.isNotBlank()) Success else Primary), modifier = Modifier.fillMaxWidth()) {
                Text(if (provider.apiKey.isNotBlank()) "Update Key" else "Save Key")
            }
        }
    }
}
