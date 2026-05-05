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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import com.amadeus.data.Task
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun TasksScreen(vm: AmadeusViewModel, nav: NavHostController) {
    val state by vm.state.collectAsState()
    var tab by remember { mutableStateOf("open") }
    var showAdd by remember { mutableStateOf(false) }

    val open = state.tasks.filter { it.status == "open" || it.status == "verifying" }
    val done = state.tasks.filter { it.status == "completed" || it.status == "failed" }

    Column(modifier = Modifier.fillMaxSize().background(Background)) {
        // Header
        Row(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Quests", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            IconButton(onClick = { showAdd = true }) {
                Icon(Icons.Default.Add, contentDescription = "Add", tint = Primary)
            }
        }

        // Tabs
        Row(modifier = Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("open" to "Active", "done" to "Done").forEach { (key, label) ->
                FilterChip(
                    selected = tab == key,
                    onClick = { tab = key },
                    label = { Text(label) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = Primary,
                        selectedLabelColor = Color.White
                    )
                )
            }
        }

        Spacer(Modifier.height(8.dp))

        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            val list = if (tab == "open") open else done
            if (list.isEmpty()) {
                item {
                    Box(modifier = Modifier.fillMaxWidth().padding(top = 60.dp), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("🎯", fontSize = 36.sp)
                            Spacer(Modifier.height(8.dp))
                            Text(if (tab == "open") "No active quests. Tap + to add one." else "No completed quests yet.", color = Muted, fontSize = 14.sp)
                        }
                    }
                }
            }
            items(list, key = { it.id }) { task ->
                TaskCard(
                    task = task,
                    onVerify = {
                        vm.beginRichVerification(task.id)
                        nav.navigate("verification")
                    },
                    onFail = { vm.failTask(task.id) },
                    onDelete = { vm.removeTask(task.id) }
                )
            }
        }
    }

    if (showAdd) {
        AddTaskDialog(onDismiss = { showAdd = false }, onAdd = { title, notes, diff ->
            vm.addTask(title, notes, diff)
            showAdd = false
        })
    }
}

@Composable
fun TaskCard(task: Task, onVerify: () -> Unit, onFail: () -> Unit, onDelete: () -> Unit) {
    val diffColor = when (task.difficulty) {
        "trivial" -> Muted; "easy" -> Success; "medium" -> Warning
        "hard" -> Primary; "epic" -> Color(0xFF8b5cf6); else -> Muted
    }
    val statusColor = when (task.status) {
        "completed" -> Success; "failed" -> Primary; "verifying" -> Warning; else -> Muted
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Card),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, Border)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(task.title, color = Foreground, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                    if (task.notes.isNotBlank()) Text(task.notes, color = Muted, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp))
                }
                IconButton(onClick = onDelete, modifier = Modifier.size(32.dp)) {
                    Icon(Icons.Default.Delete, contentDescription = null, tint = Muted, modifier = Modifier.size(16.dp))
                }
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                TaskPill(task.difficulty.uppercase(), diffColor)
                TaskPill("+${task.reward}t", Warning)
                if (task.status != "open") TaskPill(task.status.uppercase(), statusColor)
                Spacer(Modifier.weight(1f))
                if (task.status == "open") {
                    OutlinedButton(
                        onClick = onFail,
                        modifier = Modifier.height(30.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Primary),
                        border = BorderStroke(1.dp, Primary)
                    ) { Text("Fail", fontSize = 11.sp) }
                    Spacer(Modifier.width(6.dp))
                    Button(
                        onClick = onVerify,
                        modifier = Modifier.height(30.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Primary)
                    ) { Text("Verify", fontSize = 11.sp) }
                }
            }
        }
    }
}

@Composable
fun TaskPill(text: String, color: Color) {
    Box(
        modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(color.copy(alpha = 0.15f)).padding(horizontal = 6.dp, vertical = 2.dp)
    ) { Text(text, color = color, fontSize = 10.sp, fontWeight = FontWeight.SemiBold) }
}

@Composable
fun AddTaskDialog(onDismiss: () -> Unit, onAdd: (String, String, String) -> Unit) {
    var title by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var difficulty by remember { mutableStateOf("medium") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Card,
        title = { Text("New Quest", color = Foreground, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Notes (optional)") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                Text("Difficulty", color = Muted, fontSize = 12.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("easy", "medium", "hard", "epic").forEach { d ->
                        FilterChip(
                            selected = difficulty == d,
                            onClick = { difficulty = d },
                            label = { Text(d, fontSize = 11.sp) },
                            colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Primary, selectedLabelColor = Color.White)
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = { if (title.isNotBlank()) onAdd(title, notes, difficulty) }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) {
                Text("Add")
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = Muted) } }
    )
}

@Composable
fun outlinedFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = Primary, unfocusedBorderColor = Border,
    focusedLabelColor = Primary, unfocusedLabelColor = Muted,
    focusedTextColor = Foreground, unfocusedTextColor = Foreground,
    cursorColor = Primary
)
