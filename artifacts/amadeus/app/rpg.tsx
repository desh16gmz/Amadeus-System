import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { Card, Empty, FieldInput, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { uid } from "@/lib/storage";

interface Attributes {
  STR: number;
  INT: number;
  WIS: number;
  DEX: number;
  CHA: number;
  CON: number;
}

interface Skill {
  id: string;
  name: string;
  level: number;
  xp: number;
}

interface InventoryItem {
  id: string;
  name: string;
  qty: number;
  rarity: "common" | "rare" | "epic" | "legendary";
}

interface Achievement {
  id: string;
  name: string;
  unlockedAt?: number;
}

interface Character {
  name: string;
  klass: string;
  bio: string;
  attrs: Attributes;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  skills: Skill[];
  inventory: InventoryItem[];
  achievements: Achievement[];
}

const KEY = "amadeus.rpg.v1";

const DEFAULT_CHARACTER: Character = {
  name: "Desh",
  klass: "Lab Member",
  bio: "Future Gadget Lab member, 003. Hououin Kyouma's apprentice in this worldline.",
  attrs: { STR: 10, INT: 14, WIS: 12, DEX: 11, CHA: 10, CON: 11 },
  hp: 100,
  maxHp: 100,
  mp: 50,
  maxMp: 50,
  skills: [
    { id: uid(), name: "Discipline", level: 1, xp: 0 },
    { id: uid(), name: "Focus", level: 1, xp: 0 },
    { id: uid(), name: "Logic", level: 1, xp: 0 },
    { id: uid(), name: "Endurance", level: 1, xp: 0 },
  ],
  inventory: [
    { id: uid(), name: "Lab Coat", qty: 1, rarity: "rare" },
    { id: uid(), name: "Dr. Pepper", qty: 3, rarity: "common" },
  ],
  achievements: [
    { id: uid(), name: "First Worldline" },
    { id: uid(), name: "Discipline Streak ×7" },
    { id: uid(), name: "Verified Quest ×10" },
  ],
};

const RARITY_COLOR: Record<InventoryItem["rarity"], string> = {
  common: "#9ca3af",
  rare: "#60a5fa",
  epic: "#a855f7",
  legendary: "#fbbf24",
};

export default function RpgScreen() {
  const colors = useColors();
  const { economy, scores } = useAmadeus();
  const [c, setC] = useState<Character>(DEFAULT_CHARACTER);
  const [editingProfile, setEditingProfile] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [newItem, setNewItem] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v) {
        try { setC(JSON.parse(v)); } catch { /* ignore */ }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(c));
  }, [c]);

  const updateAttr = (k: keyof Attributes, delta: number) =>
    setC((p) => ({ ...p, attrs: { ...p.attrs, [k]: Math.max(1, Math.min(20, p.attrs[k] + delta)) } }));

  const addSkill = () => {
    if (!newSkill.trim()) return;
    setC((p) => ({ ...p, skills: [...p.skills, { id: uid(), name: newSkill.trim(), level: 1, xp: 0 }] }));
    setNewSkill("");
  };

  const skillXp = (id: string, delta: number) =>
    setC((p) => ({
      ...p,
      skills: p.skills.map((s) => {
        if (s.id !== id) return s;
        const xp = Math.max(0, s.xp + delta);
        const lvlThreshold = s.level * 100;
        if (xp >= lvlThreshold) return { ...s, level: s.level + 1, xp: xp - lvlThreshold };
        return { ...s, xp };
      }),
    }));

  const removeSkill = (id: string) =>
    setC((p) => ({ ...p, skills: p.skills.filter((s) => s.id !== id) }));

  const addItem = () => {
    if (!newItem.trim()) return;
    setC((p) => ({ ...p, inventory: [...p.inventory, { id: uid(), name: newItem.trim(), qty: 1, rarity: "common" }] }));
    setNewItem("");
  };

  const itemQty = (id: string, delta: number) =>
    setC((p) => ({
      ...p,
      inventory: p.inventory.map((i) =>
        i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i
      ).filter((i) => i.qty > 0),
    }));

  const cycleRarity = (id: string) => {
    const order: InventoryItem["rarity"][] = ["common", "rare", "epic", "legendary"];
    setC((p) => ({
      ...p,
      inventory: p.inventory.map((i) =>
        i.id === id ? { ...i, rarity: order[(order.indexOf(i.rarity) + 1) % 4] } : i
      ),
    }));
  };

  const totalLevel = economy.level;
  const xp = economy.xp;
  const xpNext = totalLevel * 100;

  return (
    <>
      <Stack.Screen options={{ title: "Character" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader
          title="Character Sheet"
          subtitle="LifeRPG telemetry — drives Kurisu's calibration."
          right={
            <Pressable onPress={() => setEditingProfile((v) => !v)} style={{ padding: 6 }}>
              <Feather name={editingProfile ? "check" : "edit-2"} size={16} color={colors.foreground} />
            </Pressable>
          }
        />

        <Card>
          {editingProfile ? (
            <>
              <FieldInput label="Name" value={c.name} onChangeText={(name) => setC((p) => ({ ...p, name }))} />
              <FieldInput label="Class" value={c.klass} onChangeText={(klass) => setC((p) => ({ ...p, klass }))} />
              <FieldInput label="Bio" value={c.bio} onChangeText={(bio) => setC((p) => ({ ...p, bio }))} multiline />
            </>
          ) : (
            <>
              <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>{c.name}</Text>
              <Text style={{ color: colors.primary, fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 2 }}>
                {c.klass} · LV {totalLevel}
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 8, lineHeight: 18 }}>{c.bio}</Text>
            </>
          )}
          <View style={{ marginTop: 12, gap: 6 }}>
            <Bar label="XP" value={xp} max={xpNext} color={colors.primary} colors={colors} />
            <Bar label="HP" value={c.hp} max={c.maxHp} color="#ef4444" colors={colors} />
            <Bar label="MP" value={c.mp} max={c.maxMp} color="#60a5fa" colors={colors} />
          </View>
        </Card>

        <SectionHeader title="Attributes" subtitle="6 cores · long-press +/- to adjust" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(Object.keys(c.attrs) as (keyof Attributes)[]).map((k) => (
            <Card key={k} style={{ flexBasis: "30%", flexGrow: 1, alignItems: "center", paddingVertical: 12 }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 1 }}>{k}</Text>
              <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold", marginVertical: 4 }}>
                {c.attrs[k]}
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable onPress={() => updateAttr(k, -1)} style={{ paddingHorizontal: 8 }}>
                  <Feather name="minus" size={14} color={colors.mutedForeground} />
                </Pressable>
                <Pressable onPress={() => updateAttr(k, 1)} style={{ paddingHorizontal: 8 }}>
                  <Feather name="plus" size={14} color={colors.primary} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>

        <SectionHeader title="Skills" subtitle="Train through verified quests" />
        <View style={{ gap: 6 }}>
          {c.skills.map((s) => (
            <Card key={s.id}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", flex: 1 }}>{s.name}</Text>
                <Text style={{ color: colors.primary, fontSize: 12 }}>LV {s.level}</Text>
                <Pressable onPress={() => skillXp(s.id, 25)} style={{ paddingHorizontal: 6 }}>
                  <Feather name="plus-circle" size={16} color={colors.success} />
                </Pressable>
                <Pressable onPress={() => removeSkill(s.id)} style={{ paddingHorizontal: 6 }}>
                  <Feather name="x" size={14} color={colors.mutedForeground} />
                </Pressable>
              </View>
              <View style={{ marginTop: 6 }}>
                <Bar label="" value={s.xp} max={s.level * 100} color={colors.primary} colors={colors} compact />
              </View>
            </Card>
          ))}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              value={newSkill}
              onChangeText={setNewSkill}
              placeholder="New skill (e.g. Coding)"
              placeholderTextColor={colors.mutedForeground}
              style={{
                flex: 1,
                color: colors.foreground,
                backgroundColor: colors.input,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 13,
              }}
              onSubmitEditing={addSkill}
            />
            <PrimaryButton label="Add" icon="plus" onPress={addSkill} />
          </View>
        </View>

        <SectionHeader title="Inventory" subtitle="Tap rarity badge to cycle" />
        <View style={{ gap: 6 }}>
          {c.inventory.length === 0 ? (
            <Empty title="Empty inventory" hint="Add items below." icon="package" />
          ) : (
            c.inventory.map((i) => (
              <Card key={i.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Pressable onPress={() => cycleRarity(i.id)}>
                    <View
                      style={{
                        backgroundColor: RARITY_COLOR[i.rarity] + "33",
                        borderColor: RARITY_COLOR[i.rarity],
                        borderWidth: 1,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 6,
                      }}
                    >
                      <Text style={{ color: RARITY_COLOR[i.rarity], fontSize: 9, letterSpacing: 1 }}>
                        {i.rarity.toUpperCase()}
                      </Text>
                    </View>
                  </Pressable>
                  <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1 }}>{i.name}</Text>
                  <Pressable onPress={() => itemQty(i.id, -1)} style={{ paddingHorizontal: 6 }}>
                    <Feather name="minus" size={14} color={colors.mutedForeground} />
                  </Pressable>
                  <Text style={{ color: colors.foreground, minWidth: 24, textAlign: "center" }}>{i.qty}</Text>
                  <Pressable onPress={() => itemQty(i.id, 1)} style={{ paddingHorizontal: 6 }}>
                    <Feather name="plus" size={14} color={colors.primary} />
                  </Pressable>
                </View>
              </Card>
            ))
          )}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              value={newItem}
              onChangeText={setNewItem}
              placeholder="New item"
              placeholderTextColor={colors.mutedForeground}
              style={{
                flex: 1,
                color: colors.foreground,
                backgroundColor: colors.input,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 13,
              }}
              onSubmitEditing={addItem}
            />
            <PrimaryButton label="Add" icon="plus" onPress={addItem} />
          </View>
        </View>

        <SectionHeader title="Achievements" subtitle="Awarded by the verification engine" />
        <View style={{ gap: 6 }}>
          {c.achievements.map((a) => (
            <Card key={a.id}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Feather name="award" size={16} color={a.unlockedAt ? colors.primary : colors.mutedForeground} />
                <Text style={{ color: colors.foreground, flex: 1 }}>{a.name}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
                  {a.unlockedAt ? new Date(a.unlockedAt).toLocaleDateString() : "locked"}
                </Text>
              </View>
            </Card>
          ))}
        </View>

        <Card style={{ marginTop: 16 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6 }}>
            LIVE TELEMETRY (from AMADEUS engine)
          </Text>
          <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
            <Stat label="Tokens" v={economy.tokens} colors={colors} />
            <Stat label="Streak" v={economy.streak} colors={colors} />
            <Stat label="Penalty" v={`x${economy.penaltyMultiplier}`} colors={colors} />
            <Stat label="Focus" v={scores.focus} colors={colors} />
          </View>
        </Card>
      </ScrollView>
    </>
  );
}

function Bar({
  label,
  value,
  max,
  color,
  colors,
  compact,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  colors: ReturnType<typeof useColors>;
  compact?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <View>
      {label ? (
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{label}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
            {value}/{max}
          </Text>
        </View>
      ) : null}
      <View style={{ height: compact ? 4 : 6, borderRadius: 3, backgroundColor: colors.muted, overflow: "hidden" }}>
        <View style={{ width: `${pct}%`, height: "100%", backgroundColor: color }} />
      </View>
    </View>
  );
}

function Stat({ label, v, colors }: { label: string; v: number | string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 0.6 }}>{label.toUpperCase()}</Text>
      <Text style={{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_700Bold", marginTop: 2 }}>{v}</Text>
    </View>
  );
}
