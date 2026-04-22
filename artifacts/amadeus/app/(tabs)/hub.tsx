import { Feather } from "@expo/vector-icons";
import { Link } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Card, Pill, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { CognitiveMode } from "@/lib/types";

const MODES: { id: CognitiveMode; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { id: "idle", label: "Idle", icon: "moon" },
  { id: "focus", label: "Focus", icon: "target" },
  { id: "deepwork", label: "Deep Work", icon: "cpu" },
  { id: "punishment", label: "Punishment", icon: "alert-triangle" },
  { id: "recovery", label: "Recovery", icon: "heart" },
];

export default function HubScreen() {
  const colors = useColors();
  const { mode, setMode, economy, scores } = useAmadeus();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader title="Operations Hub" subtitle="Mode controls and modules." />

      <Card>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6 }}>COGNITIVE MODE</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {MODES.map((m) => (
            <Pill key={m.id} label={m.label} active={mode === m.id} onPress={() => setMode(m.id)} />
          ))}
        </View>
        <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 10 }}>
          Active mode shapes Kurisu's tone and the proactive nudge cadence.
        </Text>
      </Card>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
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

      <View style={{ marginTop: 16, gap: 10 }}>
        <ModuleLink href="/rpg" icon="award" title="Character Sheet" subtitle="LifeRPG: attributes, skills, inventory, achievements" />
        <ModuleLink href="/notes" icon="edit-3" title="Notes" subtitle="Notion blocks: headings, todos, lists, code, quotes" />
        <ModuleLink href="/sheet" icon="grid" title="Spreadsheet" subtitle="SUM, AVG, MIN, MAX, COUNT, IF, ABS, ROUND, SQRT" />
        <ModuleLink href="/board" icon="edit-2" title="Whiteboard" subtitle="Pen, eraser, lines, rectangles, ellipses" />
        <ModuleLink href="/finance" icon="trending-up" title="Finance" subtitle="NexPlus income & expenses (read-only, no payments)" />
        <ModuleLink href="/store" icon="gift" title="Reward Store" subtitle="Spend tokens on game time, breaks, snacks" />
        <ModuleLink href="/files" icon="file-text" title="Files & Imports" subtitle="Paste PDFs/text, attach images" />
        <ModuleLink href="/memory" icon="database" title="Memory Graph" subtitle="What Kurisu remembers about you" />
        <ModuleLink href="/logs" icon="terminal" title="Logs Terminal" subtitle="Live AI requests, errors, and explanations" />
        <ModuleLink href="/settings" icon="settings" title="Providers & API Keys" subtitle="Groq, Gemini, OpenRouter, Portkey, Custom, Ollama" />
      </View>

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Feather name="shield" size={16} color={colors.success} />
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>Payment Isolation</Text>
        </View>
        <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 6, lineHeight: 17 }}>
          AMADEUS is hard-coded to refuse interaction with payment, banking, UPI, and wallet operations. Finance is observation-only.
        </Text>
      </Card>
    </ScrollView>
  );
}

function ModuleLink({ href, icon, title, subtitle }: { href: string; icon: keyof typeof Feather.glyphMap; title: string; subtitle: string }) {
  const colors = useColors();
  return (
    <Link href={href as never} asChild>
      <Pressable>
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
              <Feather name={icon} size={18} color={colors.accentForeground} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>{title}</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }}>{subtitle}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </View>
        </Card>
      </Pressable>
    </Link>
  );
}
