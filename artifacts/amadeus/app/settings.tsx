import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";

import { Card, FieldInput, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { ProviderConfig, ProviderId } from "@/lib/ai/router";

const LABELS: Record<ProviderId, string> = {
  groq: "Groq",
  gemini: "Google Gemini",
  openrouter: "OpenRouter",
  custom: "Custom (OpenAI-compatible)",
  ollama: "Ollama",
};

const HINTS: Record<ProviderId, string> = {
  groq: "Ultra-fast. Routed first when intent = speed.",
  gemini: "Reasoning core. Routed first when intent = reason.",
  openrouter: "Universal fallback gateway.",
  custom: "Any OpenAI-compatible /v1/chat/completions endpoint.",
  ollama: "Local LLM. Set base URL to your Ollama host.",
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
            On failure, AMADEUS falls through your provider order automatically — no API exhaustion errors surface to you.
          </Text>
        </Card>

        <View style={{ gap: 10 }}>
          {settings.order.map((id, idx) => {
            const p = settings.providers.find((x) => x.id === id)!;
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
                      <FieldInput
                        label="API Key"
                        value={p.apiKey || ""}
                        onChangeText={(t) => update(id, { apiKey: t })}
                        placeholder={`sk-... / your ${LABELS[p.id]} key`}
                        secureTextEntry
                        autoCapitalize="none"
                      />
                    ) : null}
                    {p.id === "custom" || p.id === "ollama" ? (
                      <FieldInput
                        label="Base URL"
                        value={p.baseUrl || ""}
                        onChangeText={(t) => update(id, { baseUrl: t })}
                        placeholder={p.id === "ollama" ? "http://localhost:11434" : "https://api.example.com"}
                        autoCapitalize="none"
                      />
                    ) : null}
                    <FieldInput
                      label="Model"
                      value={p.model || ""}
                      onChangeText={(t) => update(id, { model: t })}
                      autoCapitalize="none"
                    />
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>

        <Card style={{ marginTop: 14 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>Persona Lock</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>
            Makise Kurisu persona is hard-coded. She won't break character or assist with payments.
          </Text>
        </Card>
      </ScrollView>
    </>
  );
}
