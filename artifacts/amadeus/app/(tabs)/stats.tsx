import { Feather } from "@expo/vector-icons";
import { Link } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, G, Line, Text as SvgText } from "react-native-svg";

import { Stat3D } from "@/components/Stat3D";
import { Card, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { colorForWorldline, STEINS_GATE_DIVERGENCE } from "@/lib/worldline";

const RANK_COLORS: Record<string, string> = {
  F: "#6b7280", E: "#9ca3af", D: "#22c55e", C: "#14b8a6",
  B: "#3b82f6", A: "#8b5cf6", S: "#f59e0b", SS: "#f97316", SSS: "#dc2626",
};

export default function StatsScreen() {
  const colors = useColors();
  const { economy, scores, tasks, habits, aiSkills, worldline } = useAmadeus();

  const today = new Date();
  const dayValues = [0, 1, 2, 3, 4, 5, 6].map((offset) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - offset));
    const ds = d.toDateString();
    const completed = tasks.filter((t) => t.status === "completed" && new Date(t.createdAt).toDateString() === ds).length;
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

  const wlColor = worldline ? colorForWorldline(worldline.label) : colors.primary;
  const divergence = worldline?.divergence ?? 0;
  const progress = Math.min(1, divergence / STEINS_GATE_DIVERGENCE);

  const pulseAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const rankLabel = (level: number) => {
    if (level < 11) return "Rookie Scientist";
    if (level < 26) return "Lab Member";
    if (level < 51) return "Time Traveler";
    if (level < 76) return "Reading Steiner";
    if (level < 100) return "Divergence Shifter";
    return "Mad Scientist";
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader title="Telemetry Core" subtitle="Live cognitive & operational telemetry." />

      {/* Divergence meter widget */}
      {worldline && (
        <Link href="/worldline" asChild>
          <Pressable>
            <Card style={{ marginBottom: 14, borderColor: wlColor + "60", borderWidth: 1.5 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 1 }}>DIVERGENCE READING</Text>
                  <Animated.Text
                    style={{
                      color: wlColor,
                      fontSize: 28,
                      fontFamily: "Inter_700Bold",
                      opacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
                    }}
                  >
                    {divergence.toFixed(6)}%
                  </Animated.Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
                    {worldline.label} Worldline · {(STEINS_GATE_DIVERGENCE - divergence).toFixed(6)}% to S;G
                  </Text>
                </View>
                <Text style={{ color: wlColor, fontSize: 36, fontFamily: "Inter_700Bold" }}>{worldline.label}</Text>
              </View>
              <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 10 }}>
                <View style={{ height: 6, backgroundColor: wlColor, borderRadius: 3, width: `${Math.round(progress * 100)}%` }} />
              </View>
            </Card>
          </Pressable>
        </Link>
      )}

      {/* 3D chart */}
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

      {/* Level + rank row */}
      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>LEVEL</Text>
          <Text style={{ color: colors.foreground, fontSize: 32, fontFamily: "Inter_700Bold" }}>{economy.level}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 10, textAlign: "center" }}>{rankLabel(economy.level)}</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>XP</Text>
          <Text style={{ color: colors.foreground, fontSize: 32, fontFamily: "Inter_700Bold" }}>{economy.xp}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>lifetime</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>STREAK</Text>
          <Text style={{ color: colors.foreground, fontSize: 32, fontFamily: "Inter_700Bold" }}>{economy.streak}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>days</Text>
        </Card>
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>DISCIPLINE</Text>
          <Text style={{ color: colors.foreground, fontSize: 28, fontFamily: "Inter_700Bold" }}>{scores.discipline}</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>FOCUS</Text>
          <Text style={{ color: colors.foreground, fontSize: 28, fontFamily: "Inter_700Bold" }}>{scores.focus}</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>PRODUCTIVITY</Text>
          <Text style={{ color: colors.foreground, fontSize: 28, fontFamily: "Inter_700Bold" }}>{scores.productivity}</Text>
        </Card>
      </View>

      {/* Holographic Skill Tree */}
      <SectionHeader title="Skill Hologram" subtitle="2D node map of your evolving skill architecture." />
      <Card style={{ alignItems: "center", padding: 4 }}>
        <SkillHologram skills={aiSkills} size={320} />
        {aiSkills.length === 0 && (
          <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: "center", paddingVertical: 20 }}>
            Complete and verify tasks to grow your skill tree.{"\n"}Kurisu will map the nodes.
          </Text>
        )}
      </Card>

      {/* Skill list */}
      {aiSkills.length > 0 && (
        <View style={{ marginTop: 12, gap: 8 }}>
          {[...aiSkills]
            .sort((a, b) => {
              const rankOrder = ["F", "E", "D", "C", "B", "A", "S", "SS", "SSS"];
              return rankOrder.indexOf(b.rank) - rankOrder.indexOf(a.rank);
            })
            .slice(0, 8)
            .map((sk) => (
              <Card key={sk.id} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View
                  style={{
                    width: 36, height: 36, borderRadius: 8,
                    backgroundColor: RANK_COLORS[sk.rank] + "20",
                    borderWidth: 1, borderColor: RANK_COLORS[sk.rank],
                    alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Text style={{ color: RANK_COLORS[sk.rank], fontSize: 11, fontFamily: "Inter_700Bold" }}>{sk.rank}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>{sk.name}</Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
                    Lv {sk.level} · {sk.fragments} frags
                  </Text>
                </View>
                <Text style={{ color: RANK_COLORS[sk.rank], fontSize: 16, fontFamily: "Inter_700Bold" }}>{sk.rank}</Text>
              </Card>
            ))}
        </View>
      )}
    </ScrollView>
  );
}

function SkillHologram({ skills, size }: { skills: { id: string; name: string; rank: string; level: number; fragments: number }[]; size: number }) {
  const colors = useColors();
  if (skills.length === 0) return null;

  const cx = size / 2;
  const cy = size / 2;

  // Lay out nodes in a radial pattern
  const nodes = skills.slice(0, 12).map((sk, i) => {
    const angle = (i / Math.min(skills.length, 12)) * Math.PI * 2 - Math.PI / 2;
    const r = i === 0 ? 0 : 50 + (i % 3) * 30;
    return {
      ...sk,
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  });

  const rankOrder = ["F", "E", "D", "C", "B", "A", "S", "SS", "SSS"];

  return (
    <Svg width={size} height={size}>
      {/* Hologram background */}
      <Circle cx={cx} cy={cy} r={size / 2 - 4} fill="#050510" />

      {/* Grid lines */}
      {[30, 60, 90, 120].map((r) => (
        <Circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={colors.primary + "15"} strokeWidth={0.5} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <Line
            key={i}
            x1={cx} y1={cy}
            x2={cx + Math.cos(a) * 140}
            y2={cy + Math.sin(a) * 140}
            stroke={colors.primary + "15"} strokeWidth={0.5}
          />
        );
      })}

      {/* Connection lines */}
      {nodes.slice(1).map((node, i) => (
        <Line
          key={`line-${i}`}
          x1={nodes[0].x} y1={nodes[0].y}
          x2={node.x} y2={node.y}
          stroke={RANK_COLORS[node.rank] + "40"} strokeWidth={1}
        />
      ))}

      {/* Nodes */}
      {nodes.map((node) => {
        const rankIdx = rankOrder.indexOf(node.rank);
        const r = 6 + rankIdx * 2;
        const col = RANK_COLORS[node.rank] ?? colors.primary;
        return (
          <G key={node.id}>
            <Circle cx={node.x} cy={node.y} r={r + 4} fill={col + "20"} />
            <Circle cx={node.x} cy={node.y} r={r} fill={col + "60"} stroke={col} strokeWidth={1.5} />
            <SvgText
              x={node.x}
              y={node.y + r + 12}
              fontSize={8}
              fill={col}
              textAnchor="middle"
            >
              {node.name.length > 10 ? node.name.slice(0, 9) + "…" : node.name}
            </SvgText>
            <SvgText x={node.x} y={node.y + 3} fontSize={8} fill="#fff" textAnchor="middle">
              {node.rank}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
