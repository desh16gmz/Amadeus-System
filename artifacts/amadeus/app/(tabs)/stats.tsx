import React from "react";
import { ScrollView, Text, View } from "react-native";

import { Stat3D } from "@/components/Stat3D";
import { Card, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

export default function StatsScreen() {
  const colors = useColors();
  const { economy, scores, tasks, habits } = useAmadeus();

  // Build 7-day vector for productivity by day-of-week from completed tasks history
  const today = new Date();
  const dayValues = [0, 1, 2, 3, 4, 5, 6].map((offset) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - offset));
    const ds = d.toDateString();
    const completed = tasks.filter(
      (t) => t.status === "completed" && new Date(t.createdAt).toDateString() === ds
    ).length;
    return Math.min(100, completed * 25);
  });

  const habitValues = [0, 1, 2, 3, 4, 5, 6].map((offset) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - offset));
    const dow = d.getDay();
    const eligible = habits.filter((h) => h.weekdays.includes(dow));
    if (eligible.length === 0) return 30;
    return Math.round((eligible.length / Math.max(eligible.length, 1)) * 70);
  });

  const focusValues = [scores.focus, scores.focus - 8, scores.focus - 4, scores.focus + 6, scores.focus, scores.focus - 2, scores.focus]
    .map((x) => Math.max(10, Math.min(100, x)));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader title="Telemetry Core" subtitle="Live cognitive & operational telemetry." />

      <Card style={{ alignItems: "center" }}>
        <Stat3D
          series={[
            { label: "Focus", values: focusValues, color: colors.primary },
            { label: "Productivity", values: dayValues, color: "#60a5fa" },
            { label: "Habits", values: habitValues, color: "#4ade80" },
          ]}
          size={280}
        />
      </Card>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>LEVEL</Text>
          <Text style={{ color: colors.foreground, fontSize: 32, fontFamily: "Inter_700Bold" }}>
            {economy.level}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{economy.xp} XP</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>TOKENS</Text>
          <Text style={{ color: colors.primary, fontSize: 32, fontFamily: "Inter_700Bold" }}>
            {economy.tokens}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>x{economy.penaltyMultiplier} penalty</Text>
        </Card>
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
        <ScoreCard label="Discipline" value={scores.discipline} color={colors.primary} />
        <ScoreCard label="Focus" value={scores.focus} color="#60a5fa" />
        <ScoreCard label="Productivity" value={scores.productivity} color="#4ade80" />
      </View>

      <View style={{ marginTop: 14 }}>
        <SectionHeader title="Recent Ledger" />
        <View style={{ gap: 6 }}>
          {economy.history.slice().reverse().slice(0, 12).map((e) => (
            <View
              key={e.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 8,
                paddingHorizontal: 12,
                backgroundColor: colors.card,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ flex: 1, color: colors.foreground, fontSize: 12 }} numberOfLines={1}>
                {e.reason}
              </Text>
              <Text
                style={{
                  color: e.delta > 0 ? colors.success : e.delta < 0 ? colors.destructive : colors.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 13,
                }}
              >
                {e.delta > 0 ? "+" : ""}{e.delta}
              </Text>
            </View>
          ))}
          {economy.history.length === 0 ? (
            <Text style={{ color: colors.mutedForeground, padding: 12 }}>No transactions yet.</Text>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}

function ScoreCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <Card style={{ flex: 1, alignItems: "center" }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 0.6 }}>{label.toUpperCase()}</Text>
      <Text style={{ color, fontSize: 24, fontFamily: "Inter_700Bold", marginTop: 2 }}>{value}</Text>
      <View style={{ height: 4, backgroundColor: colors.border, borderRadius: 2, marginTop: 6, width: "100%", overflow: "hidden" }}>
        <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: "100%", backgroundColor: color }} />
      </View>
    </Card>
  );
}
