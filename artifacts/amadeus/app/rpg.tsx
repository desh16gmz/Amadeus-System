import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import { Card, Empty, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { AiSkill, RANK_COLOR, RANK_ORDER, progressToNextRank } from "@/lib/skills";

export default function RpgScreen() {
  const colors = useColors();
  const { aiSkills, lastSkillAward, resetAiSkills, economy, tasks, scores } = useAmadeus();

  const sorted = [...aiSkills].sort((a, b) => b.fragments - a.fragments);
  const top3 = sorted.slice(0, 3);
  const verifiedTasks = tasks.filter((t) => t.status === "completed").length;
  const totalFragments = aiSkills.reduce((a, b) => a + b.fragments, 0);

  const confirmReset = () => {
    Alert.alert("Reset to Zero?", "Wipes every skill rank, level, and fragment. The economy stays.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: resetAiSkills },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: "LifeRPG" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader
          title="LifeRPG · AI-Driven"
          subtitle="Verify a task. Kurisu grades it, picks 1-3 skills, awards rank-based fragments. She decides upgrades."
        />

        <Card style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
            <Stat label="Level" value={String(economy.level)} color={colors.primary} />
            <Stat label="XP" value={String(economy.xp)} color={colors.foreground} />
            <Stat label="Tokens" value={String(economy.tokens)} color="#fbbf24" />
            <Stat label="Verified" value={String(verifiedTasks)} color="#4ade80" />
            <Stat label="Skills" value={String(aiSkills.length)} color="#22d3ee" />
            <Stat label="Fragments" value={String(totalFragments)} color="#a855f7" />
            <Stat label="Discipline" value={`${scores.discipline}%`} color="#60a5fa" />
            <Stat label="Penalty" value={`x${economy.penaltyMultiplier}`} color={economy.penaltyMultiplier > 1 ? colors.destructive : colors.mutedForeground} />
          </View>
        </Card>

        <SectionHeader title="Top 3 Skills" subtitle="Bar shows fragments toward next rank." />
        {top3.length === 0 ? (
          <Card>
            <Empty
              title="Nothing trained yet"
              hint="Complete and verify a task. Kurisu will assign skill ranks based on what you actually proved."
              icon="award"
            />
          </Card>
        ) : (
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
            {top3.map((s, i) => (
              <TopSkillCard key={s.id} skill={s} rank={i + 1} colors={colors} />
            ))}
            {Array.from({ length: 3 - top3.length }).map((_, i) => (
              <View key={`empty-${i}`} style={{ flex: 1 }} />
            ))}
          </View>
        )}

        {lastSkillAward ? (
          <Card style={{ marginBottom: 12, borderColor: colors.primary, borderWidth: 1 }}>
            <Text style={{ color: colors.primary, fontSize: 10, letterSpacing: 1, fontFamily: "Inter_600SemiBold" }}>
              LAST ASSESSMENT · {new Date(lastSkillAward.ts).toLocaleString()}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
              {lastSkillAward.awarded.map((a, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: RANK_COLOR[a.rank as keyof typeof RANK_COLOR] + "22",
                    borderWidth: 1,
                    borderColor: RANK_COLOR[a.rank as keyof typeof RANK_COLOR],
                  }}
                >
                  <RankBadge rank={a.rank} small />
                  <Text style={{ color: colors.foreground, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>{a.name}</Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>+{a.fragments}</Text>
                </View>
              ))}
            </View>
            {lastSkillAward.comment ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 8, lineHeight: 17 }}>
                "{lastSkillAward.comment}"
              </Text>
            ) : null}
          </Card>
        ) : null}

        <SectionHeader
          title="All Skills"
          subtitle={aiSkills.length ? `${aiSkills.length} trained` : "Empty ledger"}
          right={
            aiSkills.length > 0 ? (
              <Pressable onPress={confirmReset} style={{ padding: 6 }}>
                <Feather name="refresh-ccw" size={16} color={colors.destructive} />
              </Pressable>
            ) : undefined
          }
        />
        {sorted.length === 0 ? null : (
          <View style={{ gap: 8 }}>
            {sorted.map((s) => (
              <SkillRow key={s.id} skill={s} colors={colors} />
            ))}
          </View>
        )}

        <Card style={{ marginTop: 16 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>How the engine works</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 18, marginTop: 6 }}>
            Every verified task triggers Kurisu to grade what you actually proved. She picks 1-3 skills (existing or new) and assigns
            each a rank from F to SSS. Rank decides fragment payout: F=1, E=3, D=6, C=10, B=16, A=24, S=36, SS=52, SSS=75. Fragments
            promote skill ranks and levels automatically. SS and SSS are reserved for genuine breakthroughs.
          </Text>
          {aiSkills.length === 0 ? null : (
            <View style={{ marginTop: 12 }}>
              <PrimaryButton label="Reset to Zero" onPress={confirmReset} variant="danger" icon="refresh-ccw" />
            </View>
          )}
        </Card>
      </ScrollView>
    </>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ minWidth: 70 }}>
      <Text style={{ color: color, fontSize: 22, fontFamily: "Inter_700Bold" }}>{value}</Text>
      <Text style={{ color: "#9ca3af", fontSize: 10, letterSpacing: 0.8 }}>{label.toUpperCase()}</Text>
    </View>
  );
}

function RankBadge({ rank, small }: { rank: string; small?: boolean }) {
  const c = RANK_COLOR[rank as keyof typeof RANK_COLOR] || "#888";
  return (
    <View
      style={{
        backgroundColor: c,
        paddingHorizontal: small ? 5 : 8,
        paddingVertical: small ? 1 : 3,
        borderRadius: 4,
        minWidth: small ? 22 : 32,
        alignItems: "center",
      }}
    >
      <Text style={{ color: "#000", fontSize: small ? 9 : 12, fontFamily: "Inter_700Bold" }}>{rank}</Text>
    </View>
  );
}

function TopSkillCard({ skill, rank, colors }: { skill: AiSkill; rank: number; colors: ReturnType<typeof useColors> }) {
  const prog = progressToNextRank(skill.fragments);
  const c = RANK_COLOR[skill.rank];
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: colors.border, gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 9, letterSpacing: 0.6 }}>#{rank}</Text>
        <View style={{ flex: 1 }} />
        <RankBadge rank={skill.rank} />
      </View>
      <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_600SemiBold" }} numberOfLines={2}>
        {skill.name}
      </Text>
      <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
        Lv {skill.level} · {skill.fragments} frags
      </Text>
      <View style={{ height: 6, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden", marginTop: 2 }}>
        <View style={{ width: `${prog.pct}%`, height: 6, backgroundColor: c }} />
      </View>
      <Text style={{ color: colors.mutedForeground, fontSize: 9 }}>
        {prog.next ? `→ ${prog.next}` : "MAX"}
      </Text>
    </View>
  );
}

function SkillRow({ skill, colors }: { skill: AiSkill; colors: ReturnType<typeof useColors> }) {
  const prog = progressToNextRank(skill.fragments);
  const c = RANK_COLOR[skill.rank];
  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <RankBadge rank={skill.rank} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{skill.name}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
            Lv {skill.level} · {skill.fragments} fragments · {prog.next ? `→ ${prog.next} (${Math.round(prog.pct)}%)` : "MAX RANK"}
          </Text>
        </View>
      </View>
      <View style={{ height: 4, backgroundColor: colors.muted, borderRadius: 2, marginTop: 8, overflow: "hidden" }}>
        <View style={{ width: `${prog.pct}%`, height: 4, backgroundColor: c }} />
      </View>
      {skill.history.length > 0 ? (
        <View style={{ flexDirection: "row", gap: 4, marginTop: 8, flexWrap: "wrap" }}>
          {skill.history.slice(-6).reverse().map((h, i) => (
            <View
              key={i}
              style={{
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 4,
                backgroundColor: (RANK_COLOR[h.rank] || "#888") + "22",
                borderWidth: 1,
                borderColor: RANK_COLOR[h.rank] || "#888",
              }}
            >
              <Text style={{ color: colors.mutedForeground, fontSize: 9 }}>
                {h.rank} +{h.fragments} · {h.reason.slice(0, 20)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

// keep RANK_ORDER referenced so it's tree-shakeable for future grid views
void RANK_ORDER;
