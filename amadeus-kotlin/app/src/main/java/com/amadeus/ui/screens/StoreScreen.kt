package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun StoreScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    var showAdd by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().background(Background)) {
        Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Reward Store", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Icon(Icons.Default.Bolt, contentDescription = null, tint = Warning, modifier = Modifier.size(16.dp))
                Text("${state.economy.balance}t", color = Warning, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.width(8.dp))
            IconButton(onClick = { showAdd = true }) { Icon(Icons.Default.Add, contentDescription = null, tint = Primary) }
        }

        LazyColumn(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(state.store, key = { it.id }) { item ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Card),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, Border)
                ) {
                    Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(item.icon, fontSize = 28.sp)
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, color = Foreground, fontWeight = FontWeight.SemiBold)
                            Text("Redeemed ${item.redeemCount}×", color = Muted, fontSize = 11.sp)
                        }
                        Button(
                            onClick = { vm.redeemItem(item.id) },
                            enabled = state.economy.balance >= item.cost,
                            colors = ButtonDefaults.buttonColors(containerColor = Primary, disabledContainerColor = Border)
                        ) {
                            Icon(Icons.Default.Bolt, contentDescription = null, modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("${item.cost}t")
                        }
                    }
                }
            }
        }
    }

    if (showAdd) {
        AddStoreItemDialog(onDismiss = { showAdd = false }, onAdd = { title, cost, icon ->
            vm.addStoreItem(title, cost, icon); showAdd = false
        })
    }
}

@Composable
fun AddStoreItemDialog(onDismiss: () -> Unit, onAdd: (String, Int, String) -> Unit) {
    var title by remember { mutableStateOf("") }
    var cost by remember { mutableStateOf("") }
    var icon by remember { mutableStateOf("🎁") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Card,
        title = { Text("New Reward", color = Foreground, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                OutlinedTextField(value = cost, onValueChange = { cost = it }, label = { Text("Token Cost") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                OutlinedTextField(value = icon, onValueChange = { icon = it }, label = { Text("Icon (emoji)") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
            }
        },
        confirmButton = {
            Button(onClick = { val c = cost.toIntOrNull() ?: return@Button; if (title.isNotBlank()) onAdd(title, c, icon) }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) { Text("Add") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = Muted) } }
    )
}
