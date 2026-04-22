import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Card, Empty, FieldInput, Pill, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { recall } from "@/lib/memory";
import { MemoryNode } from "@/lib/memory";

const KINDS: MemoryNode["kind"][] = ["conversation", "task", "habit", "goal", "emotion", "finance", "note"];

const KIND_COLOR: Record<MemoryNode["kind"], string> = {
  conversation: "#60a5fa",
  task: "#e63946",
  habit: "#4ade80",
  goal: "#a855f7",
  emotion: "#ec4899",
  finance: "#fbbf24",
  note: "#f97316",
};

export default function MemoryScreen() {
  const colors = useColors();
  const { memory } = useAmadeus();
  const [q, setQ] = useState("");
  const [kindFilter, setKindFilter] = useState<MemoryNode["kind"] | null>(null);

  const filtered = useMemo(() => {
    let arr = memory;
    if (kindFilter) arr = arr.filter((m) => m.kind === kindFilter);
    if (q.trim()) {
      const top = recall(arr, q, 30);
      return top;
    }
    return arr.slice().reverse().slice(0, 100);
  }, [memory, q, kindFilter]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const n of memory) m[n.kind] = (m[n.kind] || 0) + 1;
    return m;
  }, [memory]);

  return (
    <>
      <Stack.Screen options={{ title: "Memory Graph" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader title="Memory Graph" subtitle={`${memory.length} nodes · semantic recall`} />

        <FieldInput label="Search" value={q} onChangeText={setQ} placeholder="What does Kurisu remember about..." />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
          <Pill label="all" active={!kindFilter} onPress={() => setKindFilter(null)} />
          {KINDS.map((k) => (
            <Pill key={k} label={`${k}${counts[k] ? ` ${counts[k]}` : ""}`} active={kindFilter === k} onPress={() => setKindFilter(k)} color={KIND_COLOR[k]} />
          ))}
        </View>

        <View style={{ marginTop: 14, gap: 8 }}>
          {filtered.length === 0 ? (
            <Empty title="No memory yet" hint="Talk to Kurisu, log tasks, build the graph." icon="database" />
          ) : (
            filtered.map((m) => (
              <Card key={m.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: KIND_COLOR[m.kind] }} />
                  <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 0.6 }}>
                    {m.kind.toUpperCase()} · {new Date(m.ts).toLocaleString()}
                  </Text>
                </View>
                <Text style={{ color: colors.foreground, marginTop: 6, fontSize: 13, lineHeight: 18 }}>
                  {m.text}
                </Text>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </>
  );
}
