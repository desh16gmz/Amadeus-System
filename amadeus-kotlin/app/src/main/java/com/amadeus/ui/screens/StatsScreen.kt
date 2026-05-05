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

val RANK_COLORS = mapOf(
    "F" to Color(0xFF6b7280), "D" to Color(0xFF60a5fa), "C" to Color(0xFF4ade80),
    "B" to Color(0xFFf59e0b), "A" to Color(0xFFf97316), "S" to Color(0xFFdc2626),
    "SS" to Color(0xFFec4899), "SSS" to Color(0xFFa855f7)
)

@Composable
fun StatsScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    val div = state.worldline.divergence

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(Background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text("Stats", color = Foreground, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        }

        // Economy summary
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Card),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, Border)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Economy", color = Muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        EconStat("Balance", "${state.economy.balance}t", Warning)
                        EconStat("Earned", "${state.economy.totalEarned}t", Success)
                        EconStat("Spent", "${state.economy.totalSpent}t", Primary)
                        EconStat("Penalty ×", "${state.economy.penaltyMultiplier}", Color(0xFFf97316))
                    }
                }
            }
        }

        // Worldline divergence
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Card),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, Color(0xFF854d0e).copy(alpha = 0.5f))
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Worldline Divergence", color = Warning, fontSize = 13.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        Text(state.worldline.label, color = Warning, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(8.dp))
                    LinearProgressIndicator(
                        progress = { (div / 1.048596).toFloat().coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)),
                        color = Warning,
                        trackColor = Warning.copy(alpha = 0.2f)
                    )
                    Spacer(Modifier.height(4.dp))
                    Row(modifier = Modifier.fillMaxWidth()) {
                        Text(String.format("%.6f%%", div), color = Warning, fontSize = 11.sp, modifier = Modifier.weight(1f))
                        Text("→ 1.048596%", color = Muted, fontSize = 11.sp)
                    }
                }
            }
        }

        // Skill Hologram
        if (state.skills.isNotEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Card),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, Border)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Skill Matrix", color = Foreground, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(12.dp))
                        Box(modifier = Modifier.fillMaxWidth().height(200.dp), contentAlignment = Alignment.Center) {
                            SkillHologram(skills = state.skills)
                        }
                        Spacer(Modifier.height(12.dp))
                        state.skills.forEach { sk ->
                            val rc = RANK_COLORS[sk.rank] ?: Muted
                            Row(modifier = Modifier.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                                Box(modifier = Modifier.size(24.dp).clip(RoundedCornerShape(4.dp)).background(rc.copy(alpha = 0.2f)), contentAlignment = Alignment.Center) {
                                    Text(sk.rank, color = rc, fontSize = 9.sp, fontWeight = FontWeight.Bold)
                                }
                                Spacer(Modifier.width(8.dp))
                                Text(sk.name, color = Foreground, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.weight(1f))
                                Text("Lv ${sk.level} · ${sk.fragments} frags", color = Muted, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        }

        // Task summary
        item {
            val completed = state.tasks.count { it.status == "completed" }
            val failed = state.tasks.count { it.status == "failed" }
            val total = state.tasks.size
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Card),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, Border)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Quest Log", color = Muted, fontSize = 12.sp)
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        EconStat("Total", "$total", Foreground)
                        EconStat("Done", "$completed", Success)
                        EconStat("Failed", "$failed", Primary)
                        if (total > 0) EconStat("Win%", "${(completed * 100 / total)}%", Warning)
                    }
                }
            }
        }
    }
}

@Composable
fun EconStat(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = color, fontWeight = FontWeight.Bold, fontSize = 16.sp)
        Text(label, color = Muted, fontSize = 10.sp)
    }
}

@Composable
fun SkillHologram(skills: List<AiSkill>) {
    val n = skills.size.coerceAtLeast(3)
    androidx.compose.foundation.Canvas(modifier = Modifier.size(180.dp)) {
        val cx = size.width / 2f
        val cy = size.height / 2f
        val maxR = size.width / 2f - 10f
        val ranks = listOf("F","D","C","B","A","S","SS","SSS")

        // Grid rings
        listOf(0.33f, 0.66f, 1f).forEach { frac ->
            drawCircle(color = Color.White.copy(alpha = 0.1f), radius = maxR * frac, center = androidx.compose.ui.geometry.Offset(cx, cy), style = Stroke(1f))
        }

        // Axes
        (0 until n).forEach { i ->
            val angle = (2 * PI * i / n - PI / 2).toFloat()
            val ex = cx + maxR * cos(angle)
            val ey = cy + maxR * sin(angle)
            drawLine(Color.White.copy(alpha = 0.15f), start = androidx.compose.ui.geometry.Offset(cx, cy), end = androidx.compose.ui.geometry.Offset(ex, ey), strokeWidth = 1f)
        }

        // Skill polygon
        val points = skills.take(n).mapIndexed { i, sk ->
            val frac = ((ranks.indexOf(sk.rank) + 1f) / ranks.size.toFloat()).coerceIn(0f, 1f)
            val angle = (2 * PI * i / n - PI / 2).toFloat()
            androidx.compose.ui.geometry.Offset(cx + maxR * frac * cos(angle), cy + maxR * frac * sin(angle))
        }
        if (points.size >= 3) {
            val path = androidx.compose.ui.graphics.Path().apply {
                moveTo(points[0].x, points[0].y)
                points.drop(1).forEach { lineTo(it.x, it.y) }
                close()
            }
            drawPath(path, color = Primary.copy(alpha = 0.25f))
            drawPath(path, color = Primary, style = Stroke(2f))
            points.forEach { drawCircle(Primary, 4f, it) }
        }
    }
}
