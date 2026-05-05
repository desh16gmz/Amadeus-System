package com.amadeus.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "amadeus")

class AmadeusStorage(private val context: Context) {
    private val gson = Gson()

    private val SETTINGS_KEY = stringPreferencesKey("settings")
    private val CHAT_KEY = stringPreferencesKey("chat")
    private val SESSIONS_KEY = stringPreferencesKey("sessions")
    private val CURRENT_SESSION_KEY = stringPreferencesKey("current_session")
    private val TASKS_KEY = stringPreferencesKey("tasks")
    private val HABITS_KEY = stringPreferencesKey("habits")
    private val MISSIONS_KEY = stringPreferencesKey("missions")
    private val FINANCE_KEY = stringPreferencesKey("finance")
    private val STORE_KEY = stringPreferencesKey("store")
    private val ECONOMY_KEY = stringPreferencesKey("economy")
    private val SKILLS_KEY = stringPreferencesKey("skills")
    private val MEMORY_KEY = stringPreferencesKey("memory")
    private val POKEMON_KEY = stringPreferencesKey("pokemon")
    private val WORLDLINE_KEY = stringPreferencesKey("worldline")
    private val NOTES_KEY = stringPreferencesKey("notes")

    private inline fun <reified T> Flow<Preferences>.mapJson(key: Preferences.Key<String>, default: T): Flow<T> =
        map { prefs ->
            prefs[key]?.let { json ->
                try { gson.fromJson(json, object : TypeToken<T>() {}.type) } catch (e: Exception) { default }
            } ?: default
        }

    val settingsFlow: Flow<AppSettings> = context.dataStore.data.mapJson(SETTINGS_KEY, AppSettings())
    val chatFlow: Flow<List<ChatMessage>> = context.dataStore.data.mapJson(CHAT_KEY, emptyList())
    val sessionsFlow: Flow<List<ChatSession>> = context.dataStore.data.mapJson(SESSIONS_KEY, emptyList())
    val currentSessionFlow: Flow<String> = context.dataStore.data.map { it[CURRENT_SESSION_KEY] ?: "" }
    val tasksFlow: Flow<List<Task>> = context.dataStore.data.mapJson(TASKS_KEY, emptyList())
    val habitsFlow: Flow<List<Habit>> = context.dataStore.data.mapJson(HABITS_KEY, emptyList())
    val missionsFlow: Flow<List<Mission>> = context.dataStore.data.mapJson(MISSIONS_KEY, emptyList())
    val financeFlow: Flow<List<FinanceEntry>> = context.dataStore.data.mapJson(FINANCE_KEY, emptyList())
    val storeFlow: Flow<List<RewardItem>> = context.dataStore.data.mapJson(STORE_KEY, seedStore())
    val economyFlow: Flow<EconomyState> = context.dataStore.data.mapJson(ECONOMY_KEY, EconomyState())
    val skillsFlow: Flow<List<AiSkill>> = context.dataStore.data.mapJson(SKILLS_KEY, emptyList())
    val memoryFlow: Flow<List<MemoryNode>> = context.dataStore.data.mapJson(MEMORY_KEY, emptyList())
    val pokemonFlow: Flow<PokemonState?> = context.dataStore.data.mapJson(POKEMON_KEY, null)
    val worldlineFlow: Flow<WorldlineState> = context.dataStore.data.mapJson(WORLDLINE_KEY, WorldlineState())
    val notesFlow: Flow<List<WorkspaceNote>> = context.dataStore.data.mapJson(NOTES_KEY, emptyList())

    suspend fun <T> save(key: Preferences.Key<String>, value: T) {
        context.dataStore.edit { it[key] = gson.toJson(value) }
    }

    suspend fun saveSettings(v: AppSettings) = save(SETTINGS_KEY, v)
    suspend fun saveChat(v: List<ChatMessage>) = save(CHAT_KEY, v.takeLast(500))
    suspend fun saveSessions(v: List<ChatSession>) = save(SESSIONS_KEY, v)
    suspend fun saveCurrentSession(v: String) = context.dataStore.edit { it[CURRENT_SESSION_KEY] = v }
    suspend fun saveTasks(v: List<Task>) = save(TASKS_KEY, v)
    suspend fun saveHabits(v: List<Habit>) = save(HABITS_KEY, v)
    suspend fun saveMissions(v: List<Mission>) = save(MISSIONS_KEY, v)
    suspend fun saveFinance(v: List<FinanceEntry>) = save(FINANCE_KEY, v)
    suspend fun saveStore(v: List<RewardItem>) = save(STORE_KEY, v)
    suspend fun saveEconomy(v: EconomyState) = save(ECONOMY_KEY, v)
    suspend fun saveSkills(v: List<AiSkill>) = save(SKILLS_KEY, v)
    suspend fun saveMemory(v: List<MemoryNode>) = save(MEMORY_KEY, v.takeLast(500))
    suspend fun savePokemon(v: PokemonState?) = save(POKEMON_KEY, v)
    suspend fun saveWorldline(v: WorldlineState) = save(WORLDLINE_KEY, v)
    suspend fun saveNotes(v: List<WorkspaceNote>) = save(NOTES_KEY, v)
}
