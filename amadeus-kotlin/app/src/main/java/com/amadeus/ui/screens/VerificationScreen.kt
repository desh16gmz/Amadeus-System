package com.amadeus.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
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
import androidx.navigation.NavHostController
import com.amadeus.data.*
import com.amadeus.ui.theme.*
import com.amadeus.viewmodel.AmadeusViewModel

@Composable
fun VerificationScreen(vm: AmadeusViewModel, nav: NavHostController) {
    val state by vm.state.collectAsState()
    val rv = state.richVerification

    LaunchedEffect(rv?.state) {
        if (rv?.state == "done") {
            kotlinx.coroutines.delay(5000)
            nav.popBackStack()
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(Background), contentAlignment = Alignment.Center) {
        when {
            rv == null -> {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("No active verification.", color = Muted)
                    Spacer(Modifier.height(12.dp))
                    Button(onClick = { nav.popBackStack() }, colors = ButtonDefaults.buttonColors(containerColor = Primary)) { Text("Go Back") }
                }
            }
            rv.state == "analyzing" -> {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    CircularProgressIndicator(color = Primary)
                    Text("Analyzing: ${rv.taskTitle}", color = Foreground, fontWeight = FontWeight.SemiBold)
                    Text("Generating exam questions...", color = Muted, fontSize = 13.sp)
                    TextButton(onClick = { vm.cancelRichVerification(); nav.popBackStack() }) { Text("Cancel", color = Muted) }
                }
            }
            rv.state == "questions" -> {
                VerificationQuestion(rv = rv, vm = vm, onCancel = { vm.cancelRichVerification(); nav.popBackStack() })
            }
            rv.state == "judging" -> {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    CircularProgressIndicator(color = Primary)
                    Text("Kurisu is grading your answers...", color = Foreground, fontWeight = FontWeight.SemiBold)
                    Text("This may take a moment.", color = Muted, fontSize = 13.sp)
                }
            }
            rv.state == "done" -> {
                VerificationResult(rv = rv)
            }
        }
    }
}

@Composable
fun VerificationQuestion(rv: RichVerification, vm: AmadeusViewModel, onCancel: () -> Unit) {
    val q = rv.questions.getOrNull(rv.currentQuestion) ?: return
    var textAnswer by remember(rv.currentQuestion) { mutableStateOf("") }
    var mcqAnswer by remember(rv.currentQuestion) { mutableStateOf(-1) }
    var boolAnswers by remember(rv.currentQuestion) { mutableStateOf(listOf<Boolean?>()) }

    LaunchedEffect(rv.currentQuestion) {
        boolAnswers = List(q.statements.size) { null }
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Progress
        Row(verticalAlignment = Alignment.CenterVertically) {
            LinearProgressIndicator(
                progress = { (rv.currentQuestion + 1f) / rv.questions.size.coerceAtLeast(1) },
                modifier = Modifier.weight(1f).height(4.dp),
                color = Primary, trackColor = Primary.copy(alpha = 0.2f)
            )
            Spacer(Modifier.width(8.dp))
            Text("${rv.currentQuestion + 1}/${rv.questions.size}", color = Muted, fontSize = 12.sp)
        }

        Text(rv.taskTitle, color = Muted, fontSize = 12.sp)

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Card),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, Border)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    TaskPill(q.type.replace("_", " ").uppercase(), Primary)
                    TaskPill("${q.points}pts", Warning)
                }
                Text(q.question, color = Foreground, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)

                when (q.type) {
                    "mcq" -> {
                        q.options.forEachIndexed { i, opt ->
                            Row(
                                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp))
                                    .background(if (mcqAnswer == i) Primary.copy(alpha = 0.2f) else Color.Transparent)
                                    .clickable { mcqAnswer = i }.padding(10.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                RadioButton(selected = mcqAnswer == i, onClick = { mcqAnswer = i }, colors = RadioButtonDefaults.colors(selectedColor = Primary))
                                Spacer(Modifier.width(8.dp))
                                Text(opt, color = Foreground, fontSize = 14.sp)
                            }
                        }
                    }
                    "fill_blank", "custom_answer" -> {
                        OutlinedTextField(
                            value = textAnswer,
                            onValueChange = { textAnswer = it },
                            modifier = Modifier.fillMaxWidth(),
                            placeholder = { Text(if (q.type == "custom_answer") "Write your detailed answer here..." else "Your answer...", color = Muted) },
                            colors = outlinedFieldColors(),
                            minLines = if (q.type == "custom_answer") 5 else 2
                        )
                        if (q.minWords > 0) Text("Minimum ${q.minWords} words. Currently: ${textAnswer.trim().split(" ").filter { it.isNotBlank() }.size}", color = Muted, fontSize: 11.sp)
                    }
                    "true_false_fire" -> {
                        q.statements.forEachIndexed { i, stmt ->
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(containerColor = Background),
                                shape = RoundedCornerShape(8.dp),
                                border = BorderStroke(1.dp, Border)
                            ) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(stmt.text, color = Foreground, fontSize = 13.sp)
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        listOf(true to "TRUE", false to "FALSE").forEach { (v, label) ->
                                            val sel = boolAnswers.getOrNull(i) == v
                                            FilterChip(
                                                selected = sel,
                                                onClick = { boolAnswers = boolAnswers.toMutableList().apply { if (i < size) set(i, v) else add(v) } },
                                                label = { Text(label, fontSize = 11.sp) },
                                                colors = FilterChipDefaults.filterChipColors(selectedContainerColor = if (v) Success else Primary, selectedLabelColor = Color.White)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedButton(onClick = onCancel, border = BorderStroke(1.dp, Border), colors = ButtonDefaults.outlinedButtonColors(contentColor = Muted)) { Text("Cancel") }
            Button(
                onClick = {
                    val answer: Any? = when (q.type) {
                        "mcq" -> mcqAnswer
                        "fill_blank", "custom_answer" -> textAnswer
                        "true_false_fire" -> boolAnswers
                        else -> null
                    }
                    vm.answerRichQuestion(answer)
                },
                modifier = Modifier.weight(1f),
                colors = ButtonDefaults.buttonColors(containerColor = Primary),
                enabled = when (q.type) {
                    "mcq" -> mcqAnswer >= 0
                    "fill_blank", "custom_answer" -> textAnswer.isNotBlank()
                    "true_false_fire" -> boolAnswers.none { it == null }
                    else -> true
                }
            ) { Text("Submit Answer") }
        }
    }
}

@Composable
fun VerificationResult(rv: RichVerification) {
    val isPass = rv.verdict == "pass"
    val color = if (isPass) Success else Primary

    Column(
        modifier = Modifier.fillMaxWidth().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(if (isPass) "✅" else "❌", fontSize = 64.sp)
        Text(rv.verdict.uppercase(), color = color, fontSize = 28.sp, fontWeight = FontWeight.Bold)
        Text("${rv.score}% / 100", color = Foreground, fontSize = 20.sp)

        LinearProgressIndicator(
            progress = { rv.score / 100f },
            modifier = Modifier.fillMaxWidth().height(8.dp),
            color = color, trackColor = color.copy(alpha = 0.2f)
        )

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Card),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, color.copy(alpha = 0.3f))
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Kurisu says:", color = Muted, fontSize = 11.sp)
                Spacer(Modifier.height(4.dp))
                Text(rv.comment, color = Foreground, fontSize: 14.sp)
            }
        }

        Text("Returning to tasks in a moment...", color = Muted, fontSize = 12.sp)
    }
}
