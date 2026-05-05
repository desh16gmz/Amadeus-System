package com.amadeus.data

import com.google.gson.Gson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

data class AIMessage(val role: String, val content: String)

class AIClient {
    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()
    private val gson = Gson()

    fun streamChat(
        settings: AppSettings,
        messages: List<AIMessage>,
        intent: String = "chat"
    ): Flow<String> = flow {
        val provider = settings.providers.find { it.id == settings.activeProvider }
            ?: throw Exception("No active provider configured. Add an API key in settings.")
        if (provider.apiKey.isBlank())
            throw Exception("${provider.name} API key is empty. Configure it in Hub → Settings.")

        val maxTokens = when (intent) { "reason" -> 2048; "quick" -> 256; else -> 1024 }
        val body = gson.toJson(mapOf(
            "model" to provider.model,
            "messages" to messages.map { mapOf("role" to it.role, "content" to it.content) },
            "stream" to true,
            "max_tokens" to maxTokens,
            "temperature" to if (intent == "reason") 0.2 else 0.8
        ))

        val request = Request.Builder()
            .url("${provider.baseUrl}/chat/completions")
            .addHeader("Authorization", "Bearer ${provider.apiKey}")
            .addHeader("Content-Type", "application/json")
            .post(body.toRequestBody("application/json".toMediaType()))
            .build()

        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                val err = response.body?.string() ?: "HTTP ${response.code}"
                throw Exception("AI error ${response.code}: $err")
            }
            val source = response.body?.source() ?: throw Exception("Empty response")
            while (!source.exhausted()) {
                val line = source.readUtf8Line() ?: break
                if (!line.startsWith("data: ")) continue
                val data = line.removePrefix("data: ").trim()
                if (data == "[DONE]") break
                try {
                    val json = gson.fromJson(data, Map::class.java)
                    val choices = json["choices"] as? List<*> ?: continue
                    val delta = (choices.firstOrNull() as? Map<*, *>)?.get("delta") as? Map<*, *> ?: continue
                    val chunk = delta["content"] as? String ?: continue
                    if (chunk.isNotEmpty()) emit(chunk)
                } catch (_: Exception) { continue }
            }
        }
    }.flowOn(Dispatchers.IO)

    suspend fun oneShot(
        settings: AppSettings,
        messages: List<AIMessage>,
        intent: String = "reason"
    ): String {
        val sb = StringBuilder()
        streamChat(settings, messages, intent).collect { sb.append(it) }
        return sb.toString()
    }
}
