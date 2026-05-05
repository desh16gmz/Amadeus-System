package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun ChatScreen(vm: AmadeusViewModel) {
    val state by vm.state.collectAsState()
    var input by remember { mutableStateOf("") }
    val listState = rememberLazyListState()
    val sessionChat = state.chat.filter { it.sessionId == state.currentSessionId }

    LaunchedEffect(sessionChat.size, state.streamingContent) {
        if (sessionChat.isNotEmpty() || state.streamingContent.isNotEmpty()) {
            listState.animateScrollToItem(listState.layoutInfo.totalItemsCount.coerceAtLeast(0))
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().background(Background)
    ) {
        // Header
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("AMADEUS", color = Primary, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                Text("Makise Kurisu · ${state.sessions.find { it.id == state.currentSessionId }?.title ?: "Chat"}",
                    color = Muted, fontSize = 12.sp)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Icon(Icons.Default.Bolt, contentDescription = null, tint = Warning, modifier = Modifier.size(16.dp))
                Text("${state.economy.balance} TKN", color = Warning, fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }
        }

        Divider(color = Border, thickness = 0.5.dp)

        // Chat list
        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f).padding(horizontal = 16.dp),
            contentPadding = PaddingValues(vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (sessionChat.isEmpty() && !state.isStreaming) {
                item {
                    Column(
                        modifier = Modifier.fillMaxWidth().padding(top = 60.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text("🔬", fontSize = 48.sp)
                        Spacer(Modifier.height(12.dp))
                        Text("AMADEUS online.", color = Foreground, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        Text("Configure a provider in Hub → Settings if you haven't.", color = Muted, fontSize = 13.sp)
                        Text("Then talk to me, ${state.settings.userName}.", color = Muted, fontSize = 13.sp)
                    }
                }
            }
            items(sessionChat, key = { it.id }) { msg ->
                MessageBubble(role = msg.role, content = msg.content)
            }
            if (state.isStreaming && state.streamingContent.isNotEmpty()) {
                item {
                    MessageBubble(role = "assistant", content = state.streamingContent, isStreaming = true)
                }
            }
            if (state.isStreaming && state.streamingContent.isEmpty()) {
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.padding(start = 4.dp)) {
                        repeat(3) { i ->
                            Box(modifier = Modifier.size(6.dp).clip(RoundedCornerShape(3.dp)).background(Muted))
                        }
                    }
                }
            }
        }

        // Input bar
        Divider(color = Border, thickness = 0.5.dp)
        Row(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier.weight(1f)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Card)
                    .border(1.dp, Border, RoundedCornerShape(12.dp))
                    .padding(horizontal = 16.dp, vertical = 12.dp)
            ) {
                if (input.isEmpty()) Text("Speak, ${state.settings.userName}.", color = Muted, fontSize = 14.sp)
                BasicTextField(
                    value = input,
                    onValueChange = { input = it },
                    textStyle = androidx.compose.ui.text.TextStyle(color = Foreground, fontSize = 14.sp),
                    cursorBrush = SolidColor(Primary),
                    maxLines = 5,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            IconButton(
                onClick = {
                    if (state.isStreaming) vm.abortStream()
                    else if (input.isNotBlank()) { vm.sendMessage(input); input = "" }
                },
                modifier = Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(if (state.isStreaming) Color(0xFF7f1d1d) else Primary)
            ) {
                Icon(if (state.isStreaming) Icons.Default.Stop else Icons.Default.Send, contentDescription = null, tint = Color.White)
            }
        }
    }
}

@Composable
fun MessageBubble(role: String, content: String, isStreaming: Boolean = false) {
    val isUser = role == "user"
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
    ) {
        if (!isUser) {
            Box(
                modifier = Modifier.size(28.dp).clip(RoundedCornerShape(14.dp)).background(Primary),
                contentAlignment = Alignment.Center
            ) { Text("K", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
            Spacer(Modifier.width(8.dp))
        }
        Box(
            modifier = Modifier
                .widthIn(max = 280.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(if (isUser) Primary else Card)
                .border(if (!isUser) 1.dp else 0.dp, Border, RoundedCornerShape(12.dp))
                .padding(12.dp)
        ) {
            SimpleMarkdown(content, isUser = isUser)
        }
    }
}

@Composable
fun SimpleMarkdown(text: String, isUser: Boolean) {
    val baseColor = if (isUser) Color.White else Foreground
    val lines = text.split("\n")
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        for (line in lines) {
            when {
                line.startsWith("### ") -> Text(line.drop(4), color = baseColor, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                line.startsWith("## ") -> Text(line.drop(3), color = baseColor, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                line.startsWith("# ") -> Text(line.drop(2), color = Primary, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                line.startsWith("- ") || line.startsWith("* ") -> Text("• ${line.drop(2)}", color = baseColor, fontSize = 13.sp)
                line.startsWith("> ") -> Text(line.drop(2), color = Muted, fontStyle = FontStyle.Italic, fontSize = 13.sp)
                line.startsWith("```") -> { /* skip fences */ }
                else -> {
                    val processed = line
                        .replace(Regex("\\*\\*(.+?)\\*\\*"), "$1")
                        .replace(Regex("\\*(.+?)\\*"), "$1")
                        .replace(Regex("`(.+?)`"), "$1")
                    if (processed.isNotBlank()) Text(processed, color = baseColor, fontSize = 14.sp)
                    else if (line.isBlank() && lines.indexOf(line) > 0) Spacer(Modifier.height(4.dp))
                }
            }
        }
    }
}
