import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";

import { Card, FieldInput, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { FREE_MODEL_PRESETS, ProviderConfig, ProviderId } from "@/lib/ai/router";

const LABELS: Record<ProviderId, string> = {
  groq: "Groq",
  gemini: "Google Gemini",
  openrouter: "OpenRouter",
  portkey: "Portkey",
  custom: "Custom (OpenAI-compatible)",
  ollama: "Ollama",
};

const HINTS: Record<ProviderId, string> = {
  groq: "Ultra-fast. Free tier. Routed first when intent = speed.",
  gemini: "Reasoning core. Free tier. Routed first when intent = reason.",
  openrouter: "Universal gateway. Many free models — append :free.",
  portkey: "Universal AI gateway. Use @<integration>/<model> format.",
  custom: "Any OpenAI-compatible endpoint. Paste full URL or just the host.",
  ollama: "Local LLM. Set base URL to your Ollama host.",
};

const KEY_HELP: Record<ProviderId, string> = {
  groq: "Free key: console.groq.com/keys",
  gemini: "Free key: aistudio.google.com/apikey",
  openrouter: "Free key: openrouter.ai/keys",
  portkey: "Free key: app.portkey.ai (Settings → API Keys)",
  custom: "Bring your own — any provider exposing /v1/chat/completions",
  ollama: "No key required for local Ollama.",
};

export default function SettingsScreen() {
  const colors = useColors();
  const { settings, setSettings } = useAmadeus();

  const update = (id: ProviderId, patch: Partial<ProviderConfig>) => {
    setSettings({
      ...settings,
      providers: settings.providers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const moveUp = (id: ProviderId) => {
    const i = settings.order.indexOf(id);
    if (i <= 0) return;
    const order = [...settings.order];
    [order[i - 1], order[i]] = [order[i], order[i - 1]];
    setSettings({ ...settings, order });
  };

  return (
    <>
      <Stack.Screen options={{ title: "Providers" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader title="LLM Providers" subtitle="Multi-provider routing with automatic fallback." />

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>Routing Intent</Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
            {(["auto", "speed", "reason"] as const).map((i) => {
              const active = (settings.intent || "auto") === i;
              return (
                <Pressable
                  key={i}
                  onPress={() => setSettings({ ...settings, intent: i })}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    backgroundColor: active ? colors.primary : colors.secondary,
                  }}
                >
                  <Text style={{ color: active ? colors.primaryForeground : colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                    {i.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: colors.mutedForeground, marginTop: 8, fontSize: 12 }}>
            On failure, AMADEUS falls through your provider order automatically. Open Logs to see exactly what happened.
          </Text>
        </Card>

        <View style={{ gap: 10 }}>
          {settings.order.map((id, idx) => {
            const p = settings.providers.find((x) => x.id === id)!;
            const presets = FREE_MODEL_PRESETS[id] || [];
            return (
              <Card key={id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Pressable onPress={() => moveUp(id)} disabled={idx === 0} style={{ padding: 4, opacity: idx === 0 ? 0.3 : 1 }}>
                    <Feather name="chevron-up" size={18} color={colors.foreground} />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
                      {idx + 1}. {LABELS[p.id]}
                    </Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{HINTS[p.id]}</Text>
                  </View>
                  <Switch
                    value={p.enabled}
                    onValueChange={(v) => update(id, { enabled: v })}
                    trackColor={{ true: colors.primary, false: colors.muted }}
                  />
                </View>
                {p.enabled ? (
                  <View style={{ gap: 10, marginTop: 10 }}>
                    {p.id !== "ollama" ? (
                      <View>
                        <FieldInput
                          label="API Key"
                          value={p.apiKey || ""}
                          onChangeText={(t) => update(id, { apiKey: t })}
                          placeholder={`Your ${LABELS[p.id]} key`}
                          secureTextEntry
                          autoCapitalize="none"
                        />
                        <Text style={{ color: colors.mutedForeground, fontSize: 10, marginTop: 4 }}>{KEY_HELP[p.id]}</Text>
                      </View>
                    ) : null}
                    {p.id === "custom" || p.id === "ollama" ? (
                      <FieldInput
                        label="Base URL"
                        value={p.baseUrl || ""}
                        onChangeText={(t) => update(id, { baseUrl: t })}
                        placeholder={
                          p.id === "ollama"
                            ? "http://localhost:11434"
                            : "https://api.example.com  or  https://api.portkey.ai/v1/chat/completions"
                        }
                        autoCapitalize="none"
                      />
                    ) : null}
                    {p.id === "portkey" ? (
                      <FieldInput
                        label="Integration Slug (e.g. gemini, first-integrati-2f7012)"
                        value={p.integration || ""}
                        onChangeText={(t) => update(id, { integration: t.replace(/^@/, "").trim() })}
                        placeholder="gemini"
                        autoCapitalize="none"
                      />
                    ) : null}
                    <FieldInput
                      label={p.id === "portkey" ? "Model (without @slug/ prefix — added automatically)" : "Model"}
                      value={p.model || ""}
                      onChangeText={(t) => update(id, { model: t })}
                      autoCapitalize="none"
                    />
                    {presets.length > 0 ? (
                      <View>
                        <Text style={{ color: colors.mutedForeground, fontSize: 10, marginBottom: 4, letterSpacing: 0.6 }}>
                          FREE MODEL PRESETS — TAP TO USE
                        </Text>
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                          {presets.map((m) => {
                            const active = p.model === m;
                            return (
                              <Pressable
                                key={m}
                                onPress={() => update(id, { model: m })}
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 4,
                                  borderRadius: 999,
                                  borderWidth: 1,
                                  borderColor: active ? colors.primary : colors.border,
                                  backgroundColor: active ? colors.primary + "22" : "transparent",
                                }}
                              >
                                <Text style={{ color: active ? colors.primary : colors.foreground, fontSize: 10 }}>{m}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>

        <Card style={{ marginTop: 14 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>Persona Lock</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>
            Makise Kurisu persona is hard-coded. She believes she is herself. She won't break character or assist with payments.
          </Text>
        </Card>
      </ScrollView>
    </>
  );
}
