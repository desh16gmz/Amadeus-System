package com.amadeus.data

import java.util.UUID

fun uid() = UUID.randomUUID().toString().take(12)
fun nowMs() = System.currentTimeMillis()
fun todayKey(): String {
    val cal = java.util.Calendar.getInstance()
    return "${cal.get(java.util.Calendar.YEAR)}-${cal.get(java.util.Calendar.MONTH)+1}-${cal.get(java.util.Calendar.DAY_OF_MONTH)}"
}

// ── Settings ──────────────────────────────────────────────────────────────────
data class AIProvider(
    val id: String,
    val name: String,
    val apiKey: String = "",
    val baseUrl: String,
    val model: String,
    val enabled: Boolean = false
)

data class AppSettings(
    val providers: List<AIProvider> = defaultProviders(),
    val activeProvider: String = "groq",
    val userName: String = "Desh",
    val sernMode: Boolean = false,
    val voiceEnabled: Boolean = false,
    val theme: String = "dark"
)

fun defaultProviders() = listOf(
    AIProvider("groq", "Groq", baseUrl = "https://api.groq.com/openai/v1", model = "llama-3.3-70b-versatile"),
    AIProvider("openai", "OpenAI", baseUrl = "https://api.openai.com/v1", model = "gpt-4o-mini"),
    AIProvider("anthropic", "Anthropic", baseUrl = "https://api.anthropic.com/v1", model = "claude-3-5-haiku-20241022"),
    AIProvider("openrouter", "OpenRouter", baseUrl = "https://openrouter.ai/api/v1", model = "meta-llama/llama-3.3-70b-instruct:free"),
    AIProvider("gemini", "Gemini", baseUrl = "https://generativelanguage.googleapis.com/v1beta/openai", model = "gemini-2.0-flash")
)

// ── Chat ──────────────────────────────────────────────────────────────────────
data class ChatMessage(
    val id: String = uid(),
    val role: String,
    val content: String,
    val timestamp: Long = nowMs(),
    val sessionId: String = ""
)

data class ChatSession(
    val id: String = uid(),
    val title: String = "New Session",
    val createdAt: Long = nowMs()
)

// ── Economy ───────────────────────────────────────────────────────────────────
data class EconomyState(
    val balance: Int = 100,
    val totalEarned: Int = 0,
    val totalSpent: Int = 0,
    val penaltyMultiplier: Int = 1,
    val streak: Int = 0,
    val lastActiveDay: String = ""
)

// ── Tasks ─────────────────────────────────────────────────────────────────────
data class Task(
    val id: String = uid(),
    val title: String,
    val notes: String = "",
    val difficulty: String = "medium",
    val reward: Int = 10,
    val status: String = "open",
    val createdAt: Long = nowMs()
)

fun rewardForDifficulty(d: String) = when(d) {
    "trivial" -> 5; "easy" -> 10; "medium" -> 20; "hard" -> 40; "epic" -> 80; else -> 10
}

// ── Habits ────────────────────────────────────────────────────────────────────
data class Habit(
    val id: String = uid(),
    val title: String,
    val category: String = "work",
    val targetDays: List<String> = listOf("Mon","Tue","Wed","Thu","Fri"),
    val streak: Int = 0,
    val bestStreak: Int = 0,
    val lastCompleted: String = "",
    val completedDates: List<String> = emptyList(),
    val color: String = "#dc2626"
)

// ── Missions ──────────────────────────────────────────────────────────────────
data class MissionStep(val id: String = uid(), val title: String, val done: Boolean = false)
data class Mission(
    val id: String = uid(),
    val title: String,
    val description: String = "",
    val steps: List<MissionStep> = emptyList(),
    val reward: Int = 50,
    val status: String = "open",
    val createdAt: Long = nowMs()
)

// ── Finance ───────────────────────────────────────────────────────────────────
data class FinanceEntry(
    val id: String = uid(),
    val kind: String,
    val amount: Double,
    val category: String = "misc",
    val label: String,
    val date: String = todayKey(),
    val timestamp: Long = nowMs()
)

// ── Store ─────────────────────────────────────────────────────────────────────
data class RewardItem(
    val id: String = uid(),
    val title: String,
    val cost: Int,
    val category: String = "leisure",
    val icon: String = "🎁",
    val redeemCount: Int = 0
)

fun seedStore() = listOf(
    RewardItem(title = "1hr Gaming", cost = 20, icon = "🎮"),
    RewardItem(title = "Takeout meal", cost = 30, icon = "🍜"),
    RewardItem(title = "Movie night", cost = 40, icon = "🎬"),
    RewardItem(title = "Full day off", cost = 100, icon = "🏖️"),
    RewardItem(title = "Buy a book", cost = 25, icon = "📚")
)

// ── Pokemon ───────────────────────────────────────────────────────────────────
data class PokemonState(
    val species: String = "pikachu",
    val nickname: String = "Partner",
    val level: Int = 1,
    val xp: Int = 0,
    val xpToNext: Int = 130,
    val hunger: Int = 80,
    val affection: Int = 80,
    val energy: Int = 100,
    val evolutionStage: Int = 0,
    val mood: String = "happy",
    val totalPets: Int = 0,
    val totalMissionsWitnessed: Int = 0,
    val lastFedMs: Long = nowMs(),
    val lastPettedMs: Long = nowMs(),
    val birthTimestamp: Long = nowMs(),
    val unlocked: Boolean = false
)

val SPECIES_META = mapOf(
    "pikachu" to SpeciesMeta("Pikachu","Electric", listOf("⚡","⚡⚡","⚡⚡⚡"), listOf("Pikachu","Raichu","Alolan Raichu"), 0xFFfbbf24),
    "bulbasaur" to SpeciesMeta("Bulbasaur","Grass", listOf("🌿","🌿🌿","🌿🌿🌿"), listOf("Bulbasaur","Ivysaur","Venusaur"), 0xFF4ade80),
    "charmander" to SpeciesMeta("Charmander","Fire", listOf("🔥","🔥🔥","🔥🔥🔥"), listOf("Charmander","Charmeleon","Charizard"), 0xFFf97316),
    "squirtle" to SpeciesMeta("Squirtle","Water", listOf("💧","💧💧","💧💧💧"), listOf("Squirtle","Wartortle","Blastoise"), 0xFF60a5fa)
)

data class SpeciesMeta(val name: String, val element: String, val emoji: List<String>, val evolutions: List<String>, val color: Long)

fun xpToNext(level: Int) = (120 * (1 + level * 0.1)).toInt()
fun evolutionStage(level: Int) = when { level < 16 -> 0; level < 36 -> 1; else -> 2 }
fun computeMood(hunger: Int, affection: Int, energy: Int) = when {
    energy < 20 -> "sleeping"
    hunger < 20 || affection < 20 -> "sad"
    affection >= 80 && hunger >= 60 -> "excited"
    hunger >= 50 && affection >= 50 -> "happy"
    else -> "neutral"
}

// ── Worldline ─────────────────────────────────────────────────────────────────
data class WorldlineState(
    val divergence: Double = 0.337187,
    val label: String = "α",
    val wish: String = "",
    val onboarded: Boolean = false
)

fun labelFromDivergence(d: Double) = when {
    d >= 1.0 -> "Steins;Gate"; d >= 0.55 -> "β"; d >= 0.44 -> "γ"
    d >= 0.32 -> "α"; d >= 0.25 -> "δ"; else -> "ε"
}

fun divergenceShiftForDifficulty(difficulty: String) = when(difficulty) {
    "trivial" -> 0.001; "easy" -> 0.003; "medium" -> 0.007; "hard" -> 0.010; "epic" -> 0.020; else -> 0.001
}

val WORLDLINE_MILESTONES = listOf(
    0.5 to "Halfway. The worldline acknowledges your progress.",
    0.7 to "Significant. Few reach this without faltering.",
    0.9 to "You're close. Don't waste this reading, Okabe.",
    1.0 to "One percent. The Steins;Gate worldline is visible from here.",
    1.048596 to "1.048596%. You've reached it. El Psy Kongroo."
)

fun checkMilestone(prev: Double, next: Double): String? =
    WORLDLINE_MILESTONES.firstOrNull { (v, _) -> prev < v && next >= v }?.second

// ── Verification ──────────────────────────────────────────────────────────────
data class VerificationQuestion(
    val id: String = uid(),
    val type: String,
    val question: String,
    val points: Int = 20,
    val options: List<String> = emptyList(),
    val correctIndex: Int = -1,
    val correctAnswer: String = "",
    val correctPairs: List<String> = emptyList(),
    val correctOrder: List<String> = emptyList(),
    val statements: List<TFStatement> = emptyList(),
    val rubric: String = "",
    val minWords: Int = 0
)

data class TFStatement(val text: String, val answer: Boolean)

data class RichVerification(
    val taskId: String,
    val taskTitle: String,
    val questions: List<VerificationQuestion> = emptyList(),
    val currentQuestion: Int = 0,
    val answers: List<Pair<String, Any?>> = emptyList(),
    val earnedPoints: Int = 0,
    val totalPoints: Int = 100,
    val state: String = "analyzing",
    val score: Int = 0,
    val verdict: String = "",
    val comment: String = ""
)

// ── Memory / Skills ───────────────────────────────────────────────────────────
data class MemoryNode(
    val id: String = uid(),
    val kind: String,
    val text: String,
    val timestamp: Long = nowMs()
)

data class AiSkill(
    val id: String = uid(),
    val name: String,
    val rank: String = "F",
    val level: Int = 1,
    val fragments: Int = 0
)

// ── Notes ─────────────────────────────────────────────────────────────────────
data class WorkspaceNote(
    val id: String = uid(),
    val title: String,
    val content: String,
    val tags: List<String> = emptyList(),
    val pinned: Boolean = false,
    val createdAt: Long = nowMs(),
    val updatedAt: Long = nowMs()
)
