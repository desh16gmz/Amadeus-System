import { Feather } from "@expo/vector-icons";
import { Link } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Card, Pill, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { SPECIES_META, evolutionStageForLevel } from "@/lib/pokemon";
import { colorForWorldline, formatDivergence } from "@/lib/worldline";
import type { CognitiveMode } from "@/lib/types";

const MODES: { id: CognitiveMode; label: string; icon: keyof typeof Feather.glyphMap; desc: string }[] = [
  { id: "idle", label: "Idle", icon: "moon", desc: "Standard operation." },
  { id: "focus", label: "Focus", icon: "target", desc: "+25% habit XP, blue ring." },
  { id: "deepwork", label: "Deep Work", icon: "cpu", desc: "90-min session, 2× XP." },
  { id: "recovery", label: "Recovery", icon: "heart", desc: "-50% penalties. Limited." },
  { id: "punishment", label: "Punishment", icon: "alert-triangle", desc: "3× miss auto-trigger." },
  { id: "sern", label: "SERN ALERT", icon: "shield", desc: "High-stakes mission week." },
];

export default function HubScreen() {
  const colors = useColors();
  const { mode, setMode, economy, scores, worldline, pokemon } = useAmadeus();

  const wlColor = worldline ? colorForWorldline(worldline.label) : colors.primary;
  const pokeMeta = pokemon?.unlocked ? SPECIES_META[pokemon.species] : null;
  const pokeStage = pokemon?.unlocked ? evolutionStageForLevel(pokemon.level) : 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader title="Operations Hub" subtitle="Mode controls and AMADEUS modules." />

      {/* Quick stats row */}
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>TOKENS</Text>
          <Text style={{ color: colors.primary, fontSize: 22, fontFamily: "Inter_700Bold" }}>{economy.tokens}</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>LEVEL</Text>
          <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>{economy.level}</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>DISC</Text>
          <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>{scores.discipline}</Text>
        </Card>
      </View>

      {/* Worldline widget */}
      {worldline && (
        <Link href="/worldline" asChild>
          <Pressable>
            <Card style={{ marginBottom: 12, borderColor: wlColor + "60", borderWidth: 1.5 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Text style={{ color: wlColor, fontSize: 28, fontFamily: "Inter_700Bold" }}>{worldline.label}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: wlColor, fontSize: 16, fontFamily: "Inter_700Bold" }}>
                    {formatDivergence(worldline.divergence)}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
                    {worldline.label} Worldline · Tap to manage
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
              </View>
              {worldline.wish ? (
                <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 8, fontStyle: "italic" }} numberOfLines={1}>
                  Wish: "{worldline.wish}"
                </Text>
              ) : null}
            </Card>
          </Pressable>
        </Link>
      )}

      {/* Pokemon widget */}
      {pokemon?.unlocked && pokeMeta && (
        <Link href="/pokemon" asChild>
          <Pressable>
            <Card style={{ marginBottom: 12, borderColor: pokeMeta.color + "60", borderWidth: 1.5 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Text style={{ fontSize: 32 }}>{pokeMeta.emoji[pokeStage]}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
                    {pokemon.nickname} · Lv {pokemon.level}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
                    Hunger {pokemon.hunger}% · Affection {pokemon.affection}%
                  </Text>
                  <View style={{ height: 4, backgroundColor: colors.border, borderRadius: 2, marginTop: 6 }}>
                    <View style={{ height: 4, backgroundColor: pokeMeta.color, borderRadius: 2, width: `${pokemon.hunger}%` }} />
                  </View>
                </View>
                <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
              </View>
            </Card>
          </Pressable>
        </Link>
      )}

      {/* Cognitive mode */}
      <Card style={{ marginBottom: 14 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6, marginBottom: 10 }}>COGNITIVE MODE</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {MODES.map((m) => (
            <Pill key={m.id} label={m.label} active={mode === m.id} onPress={() => setMode(m.id)} />
          ))}
        </View>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 10 }}>
          {MODES.find((m) => m.id === mode)?.desc ?? "Standard operation."}
        </Text>
      </Card>

      {/* Module links */}
      <View style={{ gap: 10 }}>
        <ModuleLink href="/pokemon" icon="zap" title="Pokemon Companion" subtitle="Care, buffs, and evolution. Your partner in this worldline." />
        <ModuleLink href="/worldline" icon="radio" title="Worldline Tracker" subtitle="Divergence meter, Reading Steiner, and shift history." />
        <ModuleLink href="/rpg" icon="award" title="Character Sheet" subtitle="LifeRPG: attributes, skills, inventory, achievements." />
        <ModuleLink href="/notes" icon="edit-3" title="Workspace Notes" subtitle="Notion-grade notes. Kurisu has read access." />
        <ModuleLink href="/sheet" icon="grid" title="Spreadsheet" subtitle="SUM, AVG, MIN, MAX, COUNT, IF, ABS, ROUND." />
        <ModuleLink href="/board" icon="edit-2" title="Whiteboard" subtitle="Infinite canvas. Pen, shapes, stickies." />
        <ModuleLink href="/finance" icon="trending-up" title="Finance Tracker" subtitle="NexPlus income & expenses. Observation only." />
        <ModuleLink href="/store" icon="gift" title="Reward Store" subtitle="Spend tokens on breaks, game time, snacks." />
        <ModuleLink href="/files" icon="file-text" title="Files & Imports" subtitle="Paste PDFs/text, attach images." />
        <ModuleLink href="/memory" icon="database" title="Memory Graph" subtitle="What Kurisu retains about you across sessions." />
        <ModuleLink href="/logs" icon="terminal" title="System Logs" subtitle="Live AI requests, errors, explanations." />
        <ModuleLink href="/settings" icon="settings" title="Providers & API Keys" subtitle="Groq, Gemini, OpenRouter, Portkey, Custom, Ollama." />
      </View>

      {/* Payment isolation */}
      <Card style={{ marginTop: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Feather name="shield" size={16} color={colors.success} />
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>Payment Isolation — HARDCODED</Text>
        </View>
        <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 6, lineHeight: 17 }}>
          AMADEUS refuses all interaction with payment, banking, UPI, and wallet operations.
          Finance module is observation and logging only. This cannot be overridden.
        </Text>
      </Card>

      {/* SERN alert card when in SERN mode */}
      {mode === "sern" && (
        <Card style={{ marginTop: 10, borderColor: "#dc2626", borderWidth: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ fontSize: 20 }}>⚠️</Text>
            <Text style={{ color: "#dc2626", fontFamily: "Inter_700Bold" }}>SERN SURVEILLANCE ACTIVE</Text>
          </View>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 6, lineHeight: 17 }}>
            Proactive checks every 15 minutes. SERN is tracking your divergence. Do not give them the advantage.
          </Text>
        </Card>
      )}
    </ScrollView>
  );
}

function ModuleLink({ href, icon, title, subtitle }: { href: string; icon: keyof typeof Feather.glyphMap; title: string; subtitle: string }) {
  const colors = useColors();
  return (
    <Link href={href as never} asChild>
      <Pressable
        style={({ pressed }) => ({
          backgroundColor: pressed ? colors.accent : colors.card,
          borderColor: colors.border, borderWidth: 1,
          borderRadius: 12, padding: 14,
          flexDirection: "row", alignItems: "center", gap: 12,
        })}
      >
        <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: colors.primary + "15", alignItems: "center", justifyContent: "center" }}>
          <Feather name={icon} size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>{title}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }} numberOfLines={1}>{subtitle}</Text>
        </View>
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      </Pressable>
    </Link>
  );
}
