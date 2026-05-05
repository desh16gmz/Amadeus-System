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
fun FinanceScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    var showAdd by remember { mutableStateOf(false) }
    var kindFilter by remember { mutableStateOf("all") }

    val income = state.finance.filter { it.kind == "income" }.sumOf { it.amount }
    val expense = state.finance.filter { it.kind == "expense" }.sumOf { it.amount }
    val net = income - expense

    Column(modifier = Modifier.fillMaxSize().background(Background)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Finance", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                IconButton(onClick = { showAdd = true }) { Icon(Icons.Default.Add, contentDescription = null, tint = Primary) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                EconStat("Income", "+${String.format("%.0f", income)}", Success)
                EconStat("Expense", "-${String.format("%.0f", expense)}", Primary)
                EconStat("Net", "${if (net >= 0) "+" else ""}${String.format("%.0f", net)}", if (net >= 0) Success else Primary)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("all", "income", "expense").forEach { k ->
                    FilterChip(selected = kindFilter == k, onClick = { kindFilter = k }, label = { Text(k.replaceFirstChar { it.uppercase() }) },
                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Primary, selectedLabelColor = Color.White))
                }
            }
        }
        LazyColumn(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            val list = if (kindFilter == "all") state.finance else state.finance.filter { it.kind == kindFilter }
            items(list.sortedByDescending { it.timestamp }, key = { it.id }) { entry ->
                Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(10.dp), border = BorderStroke(1.dp, Border)) {
                    Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(entry.label, color = Foreground, fontWeight = FontWeight.Medium)
                            Text("${entry.category} · ${entry.date}", color = Muted, fontSize: 11.sp)
                        }
                        Text("${if (entry.kind == "income") "+" else "-"}${String.format("%.0f", entry.amount)}", color = if (entry.kind == "income") Success else Primary, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(8.dp))
                        IconButton(onClick = { vm.removeFinance(entry.id) }, modifier = Modifier.size(28.dp)) {
                            Icon(Icons.Default.Delete, contentDescription = null, tint = Muted, modifier = Modifier.size(14.dp))
                        }
                    }
                }
            }
        }
    }

    if (showAdd) {
        AddFinanceDialog(onDismiss = { showAdd = false }, onAdd = { kind, amount, label, cat ->
            vm.addFinance(kind, amount, label, cat); showAdd = false
        })
    }
}

@Composable
fun AddFinanceDialog(onDismiss: () -> Unit, onAdd: (String, Double, String, String) -> Unit) {
    var kind by remember { mutableStateOf("income") }
    var amount by remember { mutableStateOf("") }
    var label by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("misc") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Card,
        title = { Text("Add Entry", color = Foreground, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("income", "expense").forEach { k ->
                        FilterChip(selected = kind == k, onClick = { kind = k }, label = { Text(k.replaceFirstChar { it.uppercase() }) },
                            colors = FilterChipDefaults.filterChipColors(selectedContainerColor = if (k == "income") Success else Primary, selectedLabelColor = Color.White))
                    }
                }
                OutlinedTextField(value = amount, onValueChange = { amount = it }, label = { Text("Amount") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                OutlinedTextField(value = label, onValueChange = { label = it }, label = { Text("Label") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Category") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
            }
        },
        confirmButton = {
            Button(onClick = { val a = amount.toDoubleOrNull() ?: return@Button; onAdd(kind, a, label, category) }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) { Text("Add") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = Muted) } }
    )
}
