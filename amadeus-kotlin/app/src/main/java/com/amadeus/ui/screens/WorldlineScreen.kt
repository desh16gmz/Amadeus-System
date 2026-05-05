package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.amadeus.data.*
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

val WORLDLINE_OPTIONS = listOf(
    Triple("α", 0.337187, "Alpha — SERN maintains control."),
    Triple("β", 0.571024, "Beta — Kurisu lives, Mayuri is gone."),
    Triple("γ", 0.456903, "Gamma — Time machines proliferate."),
    Triple("δ", 0.275349, "Delta — Ruka's wish reshapes everything."),
    Triple("ε", 0.159513, "Epsilon — Data sparse."),
    Triple("Steins;Gate", 1.048596, "The worldline where everything works out.")
)

@Composable
fun WorldlineScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    val wl = state.worldline
    val div = wl.divergence
    var wish by remember { mutableStateOf(wl.wish) }

    Column(
        modifier = Modifier.fillMaxSize().background(Color(0xFF0a0800)).verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Worldline Divergence", color = Warning, fontSize = 22.sp, fontWeight = FontWeight.Bold)

        // Big divergence display
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF1c1505)),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(2.dp, Warning.copy(alpha = 0.5f))
        ) {
            Column(
                modifier = Modifier.padding(24.dp).fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(wl.label, color = Warning, fontSize = 48.sp, fontWeight = FontWeight.Bold, fontFamily = FontFamily.Monospace)
                Text(String.format("%.6f%%", div), color = Warning, fontSize = 20.sp, fontFamily = FontFamily.Monospace)
                LinearProgressIndicator(
                    progress = { (div / 1.048596).toFloat().coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)),
                    color = Warning,
                    trackColor = Warning.copy(alpha = 0.2f)
                )
                Text("TARGET: 1.048596% (Steins;Gate)", color = Muted, fontSize = 12.sp, fontFamily = FontFamily.Monospace)
            }
        }

        // Worldline list
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF111100)),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, Warning.copy(alpha = 0.2f))
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Known Worldlines", color = Warning, fontSize: 13.sp, fontWeight = FontWeight.SemiBold)
                WORLDLINE_OPTIONS.forEach { (label, value, desc) ->
                    val isActive = wl.label == label
                    val isBeyond = div >= value
                    Row(
                        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp))
                            .background(if (isActive) Warning.copy(alpha = 0.1f) else Color.Transparent)
                            .padding(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(label, color = if (isActive) Warning else Muted, fontSize = 16.sp, fontWeight = FontWeight.Bold, modifier = Modifier.width(80.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(String.format("%.6f%%", value), color = if (isBeyond) Warning else Muted, fontSize = 12.sp, fontFamily = FontFamily.Monospace)
                            Text(desc, color = Muted, fontSize = 11.sp)
                        }
                        if (isActive) Icon(Icons.Default.ArrowForward, contentDescription = null, tint = Warning, modifier = Modifier.size(16.dp))
                        else if (isBeyond) Icon(Icons.Default.Check, contentDescription = null, tint = Success, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }

        // D-Mail / Wish
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF110011)),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, Color(0xFF8b5cf6).copy(alpha = 0.4f))
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("D-Mail · Future Wish", color = Color(0xFF8b5cf6), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                Text("What would you send to your past self?", color = Muted, fontSize: 12.sp)
                OutlinedTextField(
                    value = wish,
                    onValueChange = { wish = it },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("Dear past me...", color = Muted) },
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFF8b5cf6),
                        unfocusedBorderColor = Color(0xFF8b5cf6).copy(alpha = 0.3f),
                        focusedTextColor = Foreground, unfocusedTextColor = Foreground,
                        cursorColor = Color(0xFF8b5cf6)
                    ),
                    minLines = 3
                )
                Button(
                    onClick = { vm.setWorldlineWish(wish) },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF8b5cf6)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Save D-Mail")
                }
            }
        }

        // Debug controls
        Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Card), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Border)) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Debug Controls", color = Muted, fontSize: 12.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { vm.shiftDivergence(0.05) }, border = BorderStroke(1.dp, Warning), colors = ButtonDefaults.outlinedButtonColors(contentColor = Warning)) { Text("+0.05") }
                    OutlinedButton(onClick = { vm.shiftDivergence(-0.05) }, border = BorderStroke(1.dp, Primary), colors = ButtonDefaults.outlinedButtonColors(contentColor = Primary)) { Text("-0.05") }
                    OutlinedButton(onClick = { vm.shiftDivergence(1.048596 - div) }, border = BorderStroke(1.dp, Success), colors = ButtonDefaults.outlinedButtonColors(contentColor = Success)) { Text("→ S;G") }
                }
            }
        }
    }
}
