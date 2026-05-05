package com.amadeus.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.amadeus.AmadeusApp
import com.amadeus.data.*
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

data class AmadeusUiState(
    val ready: Boolean = false,
    val settings: AppSettings = AppSettings(),
    val chat: List<ChatMessage> = emptyList(),
    val sessions: List<ChatSession> = emptyList(),
    val currentSessionId: String = "",
    val tasks: List<Task> = emptyList(),
    val habits: List<Habit> = emptyList(),
    val missions: List<Mission> = emptyList(),
    val finance: List<FinanceEntry> = emptyList(),
    val store: List<RewardItem> = seedStore(),
    val economy: EconomyState = EconomyState(),
    val skills: List<AiSkill> = emptyList(),
    val memory: List<MemoryNode> = emptyList(),
    val pokemon: PokemonState? = null,
    val worldline: WorldlineState = WorldlineState(),
    val notes: List<WorkspaceNote> = emptyList(),
    val isStreaming: Boolean = false,
    val streamingContent: String = "",
    val richVerification: RichVerification? = null,
    val systemMessages: List<String> = emptyList()
)

class AmadeusViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as AmadeusApp
    private val storage = app.storage
    private val ai = app.aiClient
    private val gson = Gson()

    private val _state = MutableStateFlow(AmadeusUiState())
    val state: StateFlow<AmadeusUiState> = _state.asStateFlow()

    private var streamJob: Job? = null

    init {
        viewModelScope.launch {
            combine(
                storage.settingsFlow,
                storage.chatFlow,
                storage.sessionsFlow,
                storage.currentSessionFlow,
                storage.tasksFlow
            ) { s, c, sess, cur, t -> listOf(s, c, sess, cur, t) }.collect { }

            // Bootstrap: collect all flows once
            val settings = storage.settingsFlow.first()
            val chat = storage.chatFlow.first()
            val sessions = storage.sessionsFlow.first()
            val currentSession = storage.currentSessionFlow.first()
            val tasks = storage.tasksFlow.first()
            val habits = storage.habitsFlow.first()
            val missions = storage.missionsFlow.first()
            val finance = storage.financeFlow.first()
            val store = storage.storeFlow.first()
            val economy = storage.economyFlow.first()
            val skills = storage.skillsFlow.first()
            val memory = storage.memoryFlow.first()
            val pokemon = storage.pokemonFlow.first()
            val worldline = storage.worldlineFlow.first()
            val notes = storage.notesFlow.first()

            val sessionList = if (sessions.isEmpty()) {
                val s = ChatSession(title = "Main")
                storage.saveSessions(listOf(s))
                storage.saveCurrentSession(s.id)
                listOf(s)
            } else sessions

            val curId = if (currentSession.isBlank()) sessionList.first().id else currentSession

            _state.update {
                it.copy(
                    ready = true,
                    settings = settings,
                    chat = chat,
                    sessions = sessionList,
                    currentSessionId = curId,
                    tasks = tasks,
                    habits = habits,
                    missions = missions,
                    finance = finance,
                    store = store,
                    economy = economy,
                    skills = skills,
                    memory = memory,
                    pokemon = pokemon,
                    worldline = worldline,
                    notes = notes
                )
            }

            // Pokemon decay every 10 minutes
            launch {
                while (true) {
                    delay(10 * 60_000L)
                    decayPokemon()
                }
            }
        }
    }

    // ── Persistence helpers ───────────────────────────────────────────────────
    private fun persist() {
        viewModelScope.launch {
            val s = _state.value
            storage.saveChat(s.chat)
            storage.saveSessions(s.sessions)
            storage.saveCurrentSession(s.currentSessionId)
            storage.saveTasks(s.tasks)
            storage.saveHabits(s.habits)
            storage.saveMissions(s.missions)
            storage.saveFinance(s.finance)
            storage.saveStore(s.store)
            storage.saveEconomy(s.economy)
            storage.saveSkills(s.skills)
            storage.saveMemory(s.memory)
            storage.savePokemon(s.pokemon)
            storage.saveWorldline(s.worldline)
            storage.saveNotes(s.notes)
        }
    }

    private fun persistSettings(s: AppSettings) {
        viewModelScope.launch { storage.saveSettings(s) }
    }

    // ── System messages ───────────────────────────────────────────────────────
    fun pushSystem(msg: String) {
        _state.update { it.copy(systemMessages = it.systemMessages + msg) }
    }

    fun dismissSystemMessage(idx: Int) {
        _state.update { it.copy(systemMessages = it.systemMessages.filterIndexed { i, _ -> i != idx }) }
    }

    // ── Settings ──────────────────────────────────────────────────────────────
    fun updateSettings(s: AppSettings) {
        _state.update { it.copy(settings = s) }
        persistSettings(s)
    }

    fun updateProvider(providerId: String, apiKey: String) {
        val s = _state.value.settings
        val providers = s.providers.map {
            if (it.id == providerId) it.copy(apiKey = apiKey, enabled = apiKey.isNotBlank()) else it
        }
        updateSettings(s.copy(providers = providers, activeProvider = if (apiKey.isNotBlank()) providerId else s.activeProvider))
    }

    // ── Chat / Streaming ──────────────────────────────────────────────────────
    fun sendMessage(userText: String) {
        if (userText.isBlank() || _state.value.isStreaming) return
        val session = _state.value.currentSessionId
        val userMsg = ChatMessage(role = "user", content = userText, sessionId = session)
        val history = _state.value.chat.filter { it.sessionId == session }.takeLast(20)

        _state.update { it.copy(chat = it.chat + userMsg, isStreaming = true, streamingContent = "") }

        // Auto-title session on first message
        val sess = _state.value.sessions.find { it.id == session }
        if (sess != null && sess.title == "New Session") {
            val title = userText.take(30).trim()
            _state.update { st ->
                st.copy(sessions = st.sessions.map { s -> if (s.id == session) s.copy(title = title) else s })
            }
        }

        streamJob = viewModelScope.launch {
            try {
                val messages = buildList {
                    add(AIMessage("system", KURISU_SYSTEM_PROMPT))
                    addAll(history.map { AIMessage(it.role, it.content) })
                    add(AIMessage("user", userText))
                }
                val sb = StringBuilder()
                ai.streamChat(_state.value.settings, messages).collect { chunk ->
                    sb.append(chunk)
                    _state.update { it.copy(streamingContent = sb.toString()) }
                }
                val assistantMsg = ChatMessage(role = "assistant", content = sb.toString(), sessionId = session)
                _state.update { it.copy(chat = it.chat + assistantMsg, isStreaming = false, streamingContent = "") }
                persist()
            } catch (e: Exception) {
                val errMsg = ChatMessage(role = "assistant", content = "**Error:** ${e.message}", sessionId = session)
                _state.update { it.copy(chat = it.chat + errMsg, isStreaming = false, streamingContent = "") }
            }
        }
    }

    fun abortStream() {
        streamJob?.cancel()
        _state.update { it.copy(isStreaming = false, streamingContent = "") }
    }

    // ── Sessions ──────────────────────────────────────────────────────────────
    fun createSession() {
        val s = ChatSession()
        _state.update { it.copy(sessions = it.sessions + s, currentSessionId = s.id) }
        persist()
    }

    fun switchSession(id: String) {
        _state.update { it.copy(currentSessionId = id) }
        persist()
    }

    fun renameSession(id: String, title: String) {
        _state.update { it.copy(sessions = it.sessions.map { s -> if (s.id == id) s.copy(title = title) else s }) }
        persist()
    }

    fun deleteSession(id: String) {
        val sessions = _state.value.sessions.filter { it.s -> s.id != id }
        val cur = if (_state.value.currentSessionId == id) sessions.firstOrNull()?.id ?: "" else _state.value.currentSessionId
        _state.update { it.copy(sessions = sessions, currentSessionId = cur, chat = it.chat.filter { m -> m.sessionId != id }) }
        persist()
    }

    // ── Tasks ─────────────────────────────────────────────────────────────────
    fun addTask(title: String, notes: String = "", difficulty: String = "medium") {
        val reward = rewardForDifficulty(difficulty)
        val t = Task(title = title, notes = notes, difficulty = difficulty, reward = reward)
        _state.update { it.copy(tasks = it.tasks + t) }
        persist()
    }

    fun updateTask(id: String, update: (Task) -> Task) {
        _state.update { it.copy(tasks = it.tasks.map { t -> if (t.id == id) update(t) else t }) }
        persist()
    }

    fun removeTask(id: String) {
        _state.update { it.copy(tasks = it.tasks.filter { t -> t.id != id }) }
        persist()
    }

    fun failTask(id: String) {
        val task = _state.value.tasks.find { it.id == id } ?: return
        val penalty = -(task.reward * _state.value.economy.penaltyMultiplier)
        _state.update { s ->
            s.copy(
                tasks = s.tasks.map { t -> if (t.id == id) t.copy(status = "failed") else t },
                economy = s.economy.copy(
                    balance = s.economy.balance + penalty,
                    penaltyMultiplier = s.economy.penaltyMultiplier + 1
                ),
                worldline = s.worldline.copy(
                    divergence = maxOf(0.0, s.worldline.divergence - 0.005)
                ).let { wl -> wl.copy(label = labelFromDivergence(wl.divergence)) }
            )
        }
        pushSystem("Penalty: $penalty tokens. Multiplier x${_state.value.economy.penaltyMultiplier}.")
        persist()
    }

    // ── Verification ──────────────────────────────────────────────────────────
    fun beginRichVerification(taskId: String) {
        val task = _state.value.tasks.find { it.id == taskId } ?: return
        updateTask(taskId) { it.copy(status = "verifying") }
        _state.update { it.copy(richVerification = RichVerification(taskId = taskId, taskTitle = task.title, state = "analyzing")) }

        viewModelScope.launch {
            try {
                val messages = listOf(
                    AIMessage("system", KURISU_SYSTEM_PROMPT),
                    AIMessage("user", verificationRichPrompt(task.title, task.notes))
                )
                val raw = ai.oneShot(_state.value.settings, messages)
                val questions = parseVerificationJSON(raw)
                if (questions != null && questions.size >= 3) {
                    val total = questions.sumOf { it.points }
                    _state.update { it.copy(richVerification = it.richVerification?.copy(state = "questions", questions = questions, totalPoints = total)) }
                } else {
                    val fallback = listOf(
                        VerificationQuestion(type = "custom_answer", question = "Walk me through exactly what you did for this task.", rubric = "Must mention specific steps and output", minWords = 25, points = 34),
                        VerificationQuestion(type = "custom_answer", question = "What was the concrete output or artifact of this work?", rubric = "Must name a specific deliverable", minWords = 15, points = 33),
                        VerificationQuestion(type = "custom_answer", question = "What would you do differently next time?", rubric = "Must show genuine reflection", minWords = 10, points = 33)
                    )
                    _state.update { it.copy(richVerification = it.richVerification?.copy(state = "questions", questions = fallback, totalPoints = 100)) }
                }
            } catch (e: Exception) {
                pushSystem("Verification generation failed: ${e.message}. Task reset.")
                updateTask(taskId) { it.copy(status = "open") }
                _state.update { it.copy(richVerification = null) }
            }
        }
    }

    fun answerRichQuestion(answer: Any?) {
        val rv = _state.value.richVerification ?: return
        if (rv.state != "questions") return
        val q = rv.questions.getOrNull(rv.currentQuestion) ?: return
        val pts = if (q.type == "custom_answer") 0 else scoreQuestion(q, answer)
        val newAnswers = rv.answers + (q.id to answer)
        val newEarned = rv.earnedPoints + pts
        val isLast = rv.currentQuestion >= rv.questions.size - 1

        if (!isLast) {
            _state.update { it.copy(richVerification = rv.copy(currentQuestion = rv.currentQuestion + 1, answers = newAnswers, earnedPoints = newEarned)) }
            return
        }

        _state.update { it.copy(richVerification = rv.copy(state = "judging", answers = newAnswers)) }
        viewModelScope.launch {
            var finalEarned = newEarned
            val updatedRv = _state.value.richVerification ?: return@launch

            // Grade custom_answer questions
            updatedRv.questions.forEachIndexed { i, qqq ->
                if (qqq.type == "custom_answer") {
                    val ans = newAnswers.getOrNull(i)?.second?.toString() ?: ""
                    try {
                        val raw = ai.oneShot(_state.value.settings, listOf(
                            AIMessage("system", KURISU_SYSTEM_PROMPT),
                            AIMessage("user", customAnswerJudge(qqq.question, qqq.rubric, ans))
                        ))
                        val m = Regex("\\{[\\s\\S]*\\}").find(raw)
                        if (m != null) {
                            val j = gson.fromJson(m.value, Map::class.java)
                            val score = (j["score"] as? Double)?.toInt() ?: 0
                            finalEarned += (score / 100.0 * qqq.points).toInt()
                        }
                    } catch (_: Exception) { }
                }
            }

            val task = _state.value.tasks.find { it.id == updatedRv.taskId } ?: return@launch
            val score = if (updatedRv.totalPoints > 0) (finalEarned * 100 / updatedRv.totalPoints) else 0
            val verdict = if (score >= 60) "pass" else "fail"
            val comment = when {
                score >= 90 -> "Impressive. Even by my standards. SSS rank confirmed."
                score >= 70 -> "Acceptable. The task is verified. Don't let it go to your head."
                else -> "That's not a passing score. Rejected. Penalty incoming."
            }

            if (verdict == "pass") {
                val shift = divergenceShiftForDifficulty(task.difficulty)
                _state.update { s ->
                    val newDiv = minOf(1.5, s.worldline.divergence + shift)
                    s.copy(
                        tasks = s.tasks.map { t -> if (t.id == task.id) t.copy(status = "completed") else t },
                        economy = s.economy.copy(balance = s.economy.balance + task.reward, totalEarned = s.economy.totalEarned + task.reward),
                        worldline = WorldlineState(divergence = newDiv, label = labelFromDivergence(newDiv), wish = s.worldline.wish, onboarded = s.worldline.onboarded),
                        pokemon = s.pokemon?.let { p -> addPokemonXP(p, task.reward / 2) }
                    )
                }
                val newDiv = _state.value.worldline.divergence
                val milestone = checkMilestone(newDiv - shift, newDiv)
                if (milestone != null) pushSystem("SERN READING STEINER: $milestone")
            } else {
                val penalty = -(task.reward / 2 * _state.value.economy.penaltyMultiplier)
                _state.update { s ->
                    s.copy(
                        tasks = s.tasks.map { t -> if (t.id == task.id) t.copy(status = "failed") else t },
                        economy = s.economy.copy(balance = s.economy.balance + penalty, penaltyMultiplier = s.economy.penaltyMultiplier + 1)
                    )
                }
            }

            _state.update { it.copy(richVerification = it.richVerification?.copy(state = "done", score = score, verdict = verdict, comment = comment, earnedPoints = finalEarned)) }
            pushSystem("Verification: $score% — $verdict. $comment")
            persist()
            delay(6000)
            _state.update { it.copy(richVerification = null) }
        }
    }

    fun cancelRichVerification() {
        val rv = _state.value.richVerification ?: return
        updateTask(rv.taskId) { it.copy(status = "open") }
        _state.update { it.copy(richVerification = null) }
    }

    private fun scoreQuestion(q: VerificationQuestion, answer: Any?): Int = when (q.type) {
        "mcq" -> if (answer is Int && answer == q.correctIndex) q.points else 0
        "fill_blank" -> if (answer is String && answer.trim().lowercase() == q.correctAnswer.trim().lowercase()) q.points else 0
        "true_false_fire" -> {
            if (answer is List<*>) {
                val correct = q.statements.indices.count { i -> answer.getOrNull(i) == q.statements.getOrNull(i)?.answer }
                if (q.statements.isNotEmpty()) (correct * q.points / q.statements.size) else 0
            } else 0
        }
        else -> 0
    }

    private fun parseVerificationJSON(raw: String): List<VerificationQuestion>? = try {
        val cleaned = raw.replace(Regex("```json\\s*", RegexOption.IGNORE_CASE), "").replace(Regex("```\\s*"), "").trim()
        val map = gson.fromJson(cleaned, Map::class.java)
        val arr = (map["questions"] ?: map) as? List<*> ?: return null
        val type = object : TypeToken<List<Map<String, Any>>>() {}.type
        val maps: List<Map<String, Any>> = gson.fromJson(gson.toJson(arr), type)
        maps.map { m ->
            VerificationQuestion(
                id = m["id"]?.toString() ?: uid(),
                type = m["type"]?.toString() ?: "custom_answer",
                question = m["question"]?.toString() ?: "",
                points = (m["points"] as? Double)?.toInt() ?: 20,
                options = (m["options"] as? List<*>)?.map { it.toString() } ?: emptyList(),
                correctIndex = (m["correctIndex"] as? Double)?.toInt() ?: -1,
                correctAnswer = m["correctAnswer"]?.toString() ?: "",
                rubric = m["rubric"]?.toString() ?: "",
                minWords = (m["minWords"] as? Double)?.toInt() ?: 0
            )
        }
    } catch (_: Exception) { null }

    // ── Habits ────────────────────────────────────────────────────────────────
    fun addHabit(title: String, category: String = "work") {
        _state.update { it.copy(habits = it.habits + Habit(title = title, category = category)) }
        persist()
    }

    fun toggleHabit(id: String) {
        val today = todayKey()
        _state.update { s ->
            s.copy(habits = s.habits.map { h ->
                if (h.id != id) h else {
                    val done = h.lastCompleted == today
                    if (done) {
                        h.copy(lastCompleted = "", completedDates = h.completedDates.filter { it != today }, streak = maxOf(0, h.streak - 1))
                    } else {
                        val streak = h.streak + 1
                        h.copy(lastCompleted = today, completedDates = h.completedDates + today, streak = streak, bestStreak = maxOf(h.bestStreak, streak))
                    }
                }
            })
        }
        persist()
    }

    fun removeHabit(id: String) {
        _state.update { it.copy(habits = it.habits.filter { h -> h.id != id }) }
        persist()
    }

    // ── Missions ──────────────────────────────────────────────────────────────
    fun addMission(title: String, description: String = "", steps: List<String> = emptyList(), reward: Int = 50) {
        val m = Mission(title = title, description = description, steps = steps.map { MissionStep(title = it) }, reward = reward)
        _state.update { it.copy(missions = it.missions + m) }
        persist()
    }

    fun toggleMissionStep(missionId: String, stepId: String) {
        _state.update { s ->
            s.copy(missions = s.missions.map { m ->
                if (m.id != missionId) m else
                    m.copy(steps = m.steps.map { st -> if (st.id == stepId) st.copy(done = !st.done) else st })
            })
        }
        persist()
    }

    fun removeMission(id: String) {
        _state.update { it.copy(missions = it.missions.filter { m -> m.id != id }) }
        persist()
    }

    // ── Finance ───────────────────────────────────────────────────────────────
    fun addFinance(kind: String, amount: Double, label: String, category: String = "misc") {
        _state.update { it.copy(finance = it.finance + FinanceEntry(kind = kind, amount = amount, label = label, category = category)) }
        persist()
    }

    fun removeFinance(id: String) {
        _state.update { it.copy(finance = it.finance.filter { f -> f.id != id }) }
        persist()
    }

    // ── Store ─────────────────────────────────────────────────────────────────
    fun addStoreItem(title: String, cost: Int, icon: String = "🎁") {
        _state.update { it.copy(store = it.store + RewardItem(title = title, cost = cost, icon = icon)) }
        persist()
    }

    fun redeemItem(id: String) {
        val item = _state.value.store.find { it.id == id } ?: return
        if (_state.value.economy.balance < item.cost) { pushSystem("Insufficient tokens. Earn more."); return }
        _state.update { s ->
            s.copy(
                economy = s.economy.copy(balance = s.economy.balance - item.cost, totalSpent = s.economy.totalSpent + item.cost),
                store = s.store.map { r -> if (r.id == id) r.copy(redeemCount = r.redeemCount + 1) else r }
            )
        }
        pushSystem("Redeemed: ${item.title}. Enjoy.")
        persist()
    }

    // ── Pokemon ───────────────────────────────────────────────────────────────
    fun unlockPokemon(species: String, nickname: String) {
        val p = PokemonState(species = species, nickname = nickname, unlocked = true)
        _state.update { it.copy(pokemon = p) }
        pushSystem("Pokemon companion unlocked: $nickname the $species. El Psy Kongroo.")
        persist()
    }

    fun feedPokemon() {
        _state.update { s ->
            val p = s.pokemon ?: return@update s
            val newHunger = minOf(100, p.hunger + 25)
            val mood = computeMood(newHunger, p.affection, p.energy)
            s.copy(pokemon = p.copy(hunger = newHunger, lastFedMs = nowMs(), mood = mood))
        }
        persist()
    }

    fun petPokemon() {
        _state.update { s ->
            val p = s.pokemon ?: return@update s
            val newAff = minOf(100, p.affection + 20)
            val mood = computeMood(p.hunger, newAff, p.energy)
            s.copy(pokemon = p.copy(affection = newAff, totalPets = p.totalPets + 1, lastPettedMs = nowMs(), mood = mood))
        }
        persist()
    }

    private fun addPokemonXP(p: PokemonState, amount: Int): PokemonState {
        var xp = p.xp + amount; var level = p.level; var xpToNextL = p.xpToNext
        while (xp >= xpToNextL) { xp -= xpToNextL; level++; xpToNextL = xpToNext(level) }
        return p.copy(xp = xp, level = level, xpToNext = xpToNextL, evolutionStage = evolutionStage(level))
    }

    private fun decayPokemon() {
        _state.update { s ->
            val p = s.pokemon ?: return@update s
            if (!p.unlocked) return@update s
            val hoursSinceFed = (nowMs() - p.lastFedMs) / 3_600_000.0
            val hoursSincePetted = (nowMs() - p.lastPettedMs) / 3_600_000.0
            val hunger = maxOf(0, (p.hunger - hoursSinceFed * 2).toInt())
            val affection = maxOf(0, (p.affection - hoursSincePetted * 1.5).toInt())
            s.copy(pokemon = p.copy(hunger = hunger, affection = affection, mood = computeMood(hunger, affection, p.energy)))
        }
        persist()
    }

    // ── Worldline ─────────────────────────────────────────────────────────────
    fun shiftDivergence(amount: Double) {
        _state.update { s ->
            val newDiv = maxOf(0.0, minOf(1.5, s.worldline.divergence + amount))
            val milestone = checkMilestone(s.worldline.divergence, newDiv)
            if (milestone != null) pushSystem("SERN READING STEINER: $milestone")
            s.copy(worldline = s.worldline.copy(divergence = newDiv, label = labelFromDivergence(newDiv)))
        }
        persist()
    }

    fun setWorldlineWish(wish: String) {
        _state.update { it.copy(worldline = it.worldline.copy(wish = wish)) }
        persist()
    }

    // ── Notes ─────────────────────────────────────────────────────────────────
    fun addNote(title: String, content: String, tags: List<String> = emptyList()) {
        _state.update { it.copy(notes = listOf(WorkspaceNote(title = title, content = content, tags = tags)) + it.notes) }
        persist()
    }

    fun editNote(id: String, title: String, content: String) {
        _state.update { it.copy(notes = it.notes.map { n -> if (n.id == id) n.copy(title = title, content = content, updatedAt = nowMs()) else n }) }
        persist()
    }

    fun deleteNote(id: String) {
        _state.update { it.copy(notes = it.notes.filter { n -> n.id != id }) }
        persist()
    }

    fun toggleNotePin(id: String) {
        _state.update { it.copy(notes = it.notes.map { n -> if (n.id == id) n.copy(pinned = !n.pinned) else n }) }
        persist()
    }
}
