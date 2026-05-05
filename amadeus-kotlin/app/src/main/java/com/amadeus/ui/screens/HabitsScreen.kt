package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.amadeus.data.*
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.PI

val CATEGORY_COLORS = mapOf(
    "sleep" to 0xFF6366f1.toInt(),
    "work" to 0xFFdc2626.toInt(),
    "health" to 0xFF22c55e.toInt(),
    "personal" to 0xFFf59e0b.toInt(),
    "custom" to 0xFF8b5cf6.toInt()
)

val CATEGORY_RADII = listOf(58f, 78f, 98f, 118f, 138f)
val CATEGORIES = listOf("sleep", "work", "health", "personal", "custom")

@Composable
fun HabitsScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    var showAdd by remember { mutableStateOf(false) }
    val today = todayKey()

    Column(modifier = Modifier.fillMaxSize().background(Background)) {
        Row(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Habit Clock", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            IconButton(onClick = { showAdd = true }) {
                Icon(Icons.Default.Add, contentDescription = null, tint = Primary)
            }
        }

        // Ring Clock SVG Canvas
        Box(modifier = Modifier.fillMaxWidth().height(320.dp), contentAlignment = Alignment.Center) {
            RingClock(habits = state.habits, today = today)
        }

        // Legend
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            CATEGORIES.forEach { cat ->
                val color = Color(CATEGORY_COLORS[cat]?.toLong()?.or(0xFF000000L) ?: 0xFFdc2626L)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Box(modifier = Modifier.size(8.dp).clip(CircleShape).background(color))
                    Text(cat.replaceFirstChar { it.uppercase() }, color = Muted, fontSize = 10.sp)
                }
            }
        }

        Spacer(Modifier.height(8.dp))
        Divider(color = Border, thickness = 0.5.dp)

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(state.habits, key = { it.id }) { habit ->
                HabitRow(habit = habit, today = today,
                    onToggle = { vm.toggleHabit(habit.id) },
                    onDelete = { vm.removeHabit(habit.id) })
            }
            if (state.habits.isEmpty()) {
                item {
                    Box(modifier = Modifier.fillMaxWidth().padding(top = 20.dp), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("🔄", fontSize = 32.sp)
                            Spacer(Modifier.height(6.dp))
                            Text("No habits yet. Build your routine.", color = Muted, fontSize = 13.sp)
                        }
                    }
                }
            }
        }
    }

    if (showAdd) {
        AddHabitDialog(onDismiss = { showAdd = false }, onAdd = { title, cat ->
            vm.addHabit(title, cat); showAdd = false
        })
    }
}

@Composable
fun RingClock(habits: List<Habit>, today: String) {
    androidx.compose.foundation.Canvas(modifier = Modifier.size(300.dp)) {
        val cx = size.width / 2f
        val cy = size.height / 2f
        val ringWidth = 16f

        CATEGORIES.forEachIndexed { i, cat ->
            val radius = CATEGORY_RADII.getOrNull(i) ?: return@forEachIndexed
            val catHabits = habits.filter { (it.category ?: "work") == cat }
            val total = catHabits.size
            val done = catHabits.count { it.lastCompleted == today }
            val sweep = if (total > 0) (done.toFloat() / total) * 360f else 0f
            val colorInt = CATEGORY_COLORS[cat] ?: 0xFFdc2626.toInt()
            val color = Color(colorInt.toLong() or 0xFF000000L)

            // Track
            drawCircle(color = color.copy(alpha = 0.15f), radius = radius.dp.toPx(), center = androidx.compose.ui.geometry.Offset(cx, cy), style = Stroke(width = ringWidth))
            // Fill
            if (sweep > 0f) {
                drawArc(
                    color = color,
                    startAngle = -90f,
                    sweepAngle = sweep,
                    useCenter = false,
                    topLeft = androidx.compose.ui.geometry.Offset(cx - radius.dp.toPx(), cy - radius.dp.toPx()),
                    size = androidx.compose.ui.geometry.Size(radius.dp.toPx() * 2, radius.dp.toPx() * 2),
                    style = Stroke(width = ringWidth, cap = androidx.compose.ui.graphics.StrokeCap.Round)
                )
            }
        }

        // Center dot
        drawCircle(color = Primary, radius = 6.dp.toPx(), center = androidx.compose.ui.geometry.Offset(cx, cy))
    }
}

@Composable
fun HabitRow(habit: Habit, today: String, onToggle: () -> Unit, onDelete: () -> Unit) {
    val done = habit.lastCompleted == today
    val catColor = Color(CATEGORY_COLORS[habit.category]?.toLong()?.or(0xFF000000L) ?: 0xFFdc2626L)

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Card),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, if (done) catColor.copy(alpha = 0.5f) else Border)
    ) {
        Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(8.dp).clip(CircleShape).background(catColor)
            )
            Spacer(Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(habit.title, color = if (done) Muted else Foreground, fontWeight = FontWeight.Medium, fontSize = 14.sp)
                Text("Streak: ${habit.streak} · Best: ${habit.bestStreak}", color = Muted, fontSize: 11.sp)
            }
            IconButton(onClick = onToggle, modifier = Modifier.size(36.dp)) {
                Icon(
                    if (done) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                    contentDescription = null,
                    tint = if (done) catColor else Muted
                )
            }
            IconButton(onClick = onDelete, modifier = Modifier.size(36.dp)) {
                Icon(Icons.Default.Delete, contentDescription = null, tint = Muted, modifier = Modifier.size(16.dp))
            }
        }
    }
}

@Composable
fun AddHabitDialog(onDismiss: () -> Unit, onAdd: (String, String) -> Unit) {
    var title by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("work") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Card,
        title = { Text("New Habit", color = Foreground, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Habit") }, modifier = Modifier.fillMaxWidth(), colors = outlinedFieldColors())
                Text("Category", color = Muted, fontSize = 12.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                    CATEGORIES.forEach { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat, fontSize = 11.sp) },
                            colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Primary, selectedLabelColor = Color.White)
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = { if (title.isNotBlank()) onAdd(title, category) }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) {
                Text("Add")
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = Muted) } }
    )
}
