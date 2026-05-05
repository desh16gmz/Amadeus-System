import { Feather } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert, Pressable, ScrollView, Switch, Text, TextInput, View,
} from "react-native";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { FREE_MODEL_PRESETS, ProviderConfig, ProviderId } from "@/lib/ai/router";

const PROVIDER_META: Record<ProviderId, { label: string; hint: string; keyHelp: string; emoji: string }> = {
  groq:       { label: "Groq",                     hint: "Ultra-fast. Free tier. Llama 3.3 70B.",        keyHelp: "console.groq.com/keys",           emoji: "⚡" },
  gemini:     { label: "Google Gemini",             hint: "Reasoning core. Free tier. Gemini Flash.",     keyHelp: "aistudio.google.com/apikey",       emoji: "🔷" },
  openrouter: { label: "OpenRouter",                hint: "Universal gateway. Many free :free models.",   keyHelp: "openrouter.ai/keys",              emoji: "🌐" },
  portkey:    { label: "Portkey",                   hint: "AI gateway — @integration/model format.",      keyHelp: "app.portkey.ai",                  emoji: "🔑" },
  custom:     { label: "Custom Endpoint",           hint: "Any OpenAI-compatible endpoint.",              keyHelp: "Bring your own provider URL",     emoji: "🔧" },
  ollama:     { label: "Ollama (Local)",            hint: "Run models locally on your machine.",          keyHelp: "No API key needed",               emoji: "🖥️" },
};

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { settings, setSettings } = useAmadeus();
  const [expandedProvider, setExpandedProvider] = useState<ProviderId | null>(null);
  const [showKeys, setShowKeys] = useState<Record<ProviderId, boolean>>({} as any);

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

  const toggleKey = (id: ProviderId) => setShowKeys((p) => ({ ...p, [id]: !p[id] }));

  const enabledCount = settings.providers.filter((p) => p.enabled).length;

  return (
    <>
      <Stack.Screen options={{ title: "Settings", headerShown: false }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Header */}
        <View style={{ padding: 20, paddingTop: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable onPress={() => router.back()} style={{ padding: 8 }}>
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.foreground, fontSize: 24, fontFamily: "Inter_700Bold" }}>Settings</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 2 }}>
              Configure AMADEUS · El Psy Kongroo
            </Text>
          </View>
        </View>

        {/* Status bar */}
        <View style={{ marginHorizontal: 20, marginBottom: 20, backgroundColor: enabledCount > 0 ? colors.success + "15" : colors.destructive + "15", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: enabledCount > 0 ? colors.success + "40" : colors.destructive + "40" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Feather name={enabledCount > 0 ? "check-circle" : "alert-circle"} size={18} color={enabledCount > 0 ? colors.success : colors.destructive} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: enabledCount > 0 ? colors.success : colors.destructive, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>
                {enabledCount > 0 ? `${enabledCount} provider${enabledCount > 1 ? "s" : ""} active` : "No AI providers configured"}
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 13, marginTop: 2 }}>
                {enabledCount > 0 ? "Cascade routing enabled — best model wins." : "Enable at least one provider to use AMADEUS."}
              </Text>
            </View>
          </View>
        </View>

        {/* Routing intent */}
        <SectionLabel label="ROUTING INTENT" />
        <View style={{ marginHorizontal: 20, marginBottom: 20, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12 }}>
          <Text style={{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_600SemiBold" }}>Response Strategy</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["auto", "speed", "reason"] as const).map((intent) => {
              const active = (settings.intent || "auto") === intent;
              const desc = intent === "auto" ? "Balanced" : intent === "speed" ? "Fast · Groq first" : "Deep · Gemini first";
              return (
                <Pressable
                  key={intent}
                  onPress={() => setSettings({ ...settings, intent })}
                  style={{
                    flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: "center",
                    backgroundColor: active ? colors.primary : colors.secondary,
                    borderWidth: active ? 0 : 1, borderColor: colors.border,
                  }}
                >
                  <Text style={{ color: active ? "#fff" : colors.foreground, fontFamily: "Inter_700Bold", fontSize: 14 }}>
                    {intent.toUpperCase()}
                  </Text>
                  <Text style={{ color: active ? "#ffffff99" : colors.mutedForeground, fontSize: 12, marginTop: 2 }}>
                    {desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, lineHeight: 20 }}>
            On failure, AMADEUS cascades through your provider list automatically. Check Logs for details.
          </Text>
        </View>

        {/* AI Providers */}
        <SectionLabel label="AI PROVIDERS" />
        <View style={{ marginHorizontal: 20, gap: 10, marginBottom: 20 }}>
          {settings.order.map((id, idx) => {
            const p = settings.providers.find((x) => x.id === id)!;
            const m = PROVIDER_META[id];
            const presets = FREE_MODEL_PRESETS[id] || [];
            const expanded = expandedProvider === id;
            const visible = showKeys[id];

            return (
              <View key={id} style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: p.enabled ? colors.primary + "50" : colors.border, overflow: "hidden" }}>
                {/* Provider header */}
                <Pressable
                  onPress={() => setExpandedProvider(expanded ? null : id)}
                  style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 12 }}
                >
                  <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: p.enabled ? colors.primary + "20" : colors.secondary, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 20 }}>{m.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>{idx + 1}. {m.label}</Text>
                      {p.enabled && <View style={{ backgroundColor: colors.success + "25", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: colors.success, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>ON</Text></View>}
                    </View>
                    <Text style={{ color: colors.mutedForeground, fontSize: 13, marginTop: 2 }}>{m.hint}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Switch
                      value={p.enabled}
                      onValueChange={(v) => { update(id, { enabled: v }); if (v) setExpandedProvider(id); }}
                      trackColor={{ true: colors.primary, false: colors.muted }}
                      thumbColor="#fff"
                    />
                    <Feather name={expanded ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
                  </View>
                </Pressable>

                {/* Expanded config */}
                {expanded && (
                  <View style={{ padding: 16, paddingTop: 0, gap: 12 }}>
                    <View style={{ height: 1, backgroundColor: colors.border }} />

                    {p.id !== "ollama" && (
                      <View style={{ gap: 6 }}>
                        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>API Key</Text>
                        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                          <TextInput
                            value={p.apiKey || ""}
                            onChangeText={(t) => update(id, { apiKey: t })}
                            secureTextEntry={!visible}
                            placeholder={`Your ${m.label} API key`}
                            placeholderTextColor={colors.mutedForeground}
                            autoCapitalize="none"
                            style={{
                              flex: 1, backgroundColor: colors.secondary, borderRadius: 10, color: colors.foreground,
                              paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border,
                            }}
                          />
                          <Pressable onPress={() => toggleKey(id)} style={{ padding: 10 }}>
                            <Feather name={visible ? "eye-off" : "eye"} size={18} color={colors.mutedForeground} />
                          </Pressable>
                        </View>
                        <Text style={{ color: colors.primary, fontSize: 13 }}>🔗 {m.keyHelp}</Text>
                      </View>
                    )}

                    {(p.id === "custom" || p.id === "ollama") && (
                      <View style={{ gap: 6 }}>
                        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>Base URL</Text>
                        <TextInput
                          value={p.baseUrl || ""}
                          onChangeText={(t) => update(id, { baseUrl: t })}
                          placeholder={p.id === "ollama" ? "http://localhost:11434" : "https://api.example.com/v1"}
                          placeholderTextColor={colors.mutedForeground}
                          autoCapitalize="none"
                          style={{
                            backgroundColor: colors.secondary, borderRadius: 10, color: colors.foreground,
                            paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border,
                          }}
                        />
                      </View>
                    )}

                    {p.id === "portkey" && (
                      <View style={{ gap: 6 }}>
                        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>Integration Slug</Text>
                        <TextInput
                          value={p.integration || ""}
                          onChangeText={(t) => update(id, { integration: t.replace(/^@/, "").trim() })}
                          placeholder="gemini"
                          placeholderTextColor={colors.mutedForeground}
                          autoCapitalize="none"
                          style={{
                            backgroundColor: colors.secondary, borderRadius: 10, color: colors.foreground,
                            paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border,
                          }}
                        />
                      </View>
                    )}

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>Model</Text>
                      <TextInput
                        value={p.model || ""}
                        onChangeText={(t) => update(id, { model: t })}
                        placeholder="model-name"
                        placeholderTextColor={colors.mutedForeground}
                        autoCapitalize="none"
                        style={{
                          backgroundColor: colors.secondary, borderRadius: 10, color: colors.foreground,
                          paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border,
                        }}
                      />
                    </View>

                    {presets.length > 0 && (
                      <View style={{ gap: 8 }}>
                        <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium" }}>FREE PRESETS — TAP TO USE</Text>
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                          {presets.map((model) => {
                            const active = p.model === model;
                            return (
                              <Pressable
                                key={model}
                                onPress={() => update(id, { model })}
                                style={{
                                  paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
                                  borderWidth: 1, borderColor: active ? colors.primary : colors.border,
                                  backgroundColor: active ? colors.primary + "20" : "transparent",
                                }}
                              >
                                <Text style={{ color: active ? colors.primary : colors.foreground, fontSize: 13 }}>{model}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    )}

                    {idx > 0 && (
                      <Pressable onPress={() => moveUp(id)} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Feather name="arrow-up" size={14} color={colors.mutedForeground} />
                        <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>Move up in cascade order</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Identity lock */}
        <SectionLabel label="PERSONA" />
        <View style={{ marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 20, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ fontSize: 20 }}>🔬</Text>
            <Text style={{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_600SemiBold" }}>Makise Kurisu · Identity Lock</Text>
          </View>
          <Text style={{ color: colors.mutedForeground, fontSize: 14, lineHeight: 22 }}>
            Kurisu's personality, memory, and worldline awareness are hard-locked. She will not break character, add disclaimers, or pretend to be anything else. That's non-negotiable.
          </Text>
          <View style={{ backgroundColor: colors.primary + "15", borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.primary + "30" }}>
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>El Psy Kongroo.</Text>
          </View>
        </View>

        {/* About */}
        <SectionLabel label="ABOUT" />
        <View style={{ marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 20, gap: 8 }}>
          <AboutRow label="System" value="AMADEUS v3.0" />
          <AboutRow label="Persona" value="Makise Kurisu" />
          <AboutRow label="Target Divergence" value="1.048596% (Steins;Gate)" />
          <AboutRow label="Codephrase" value="El Psy Kongroo" />
          <AboutRow label="Build" value="Expo SDK 51 · React Native" />
        </View>

      </ScrollView>
    </>
  );
}

function SectionLabel({ label }: { label: string }) {
  const colors = useColors();
  return (
    <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginHorizontal: 20, marginBottom: 10 }}>
      {label}
    </Text>
  );
}

function AboutRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4 }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_500Medium" }}>{value}</Text>
    </View>
  );
}
