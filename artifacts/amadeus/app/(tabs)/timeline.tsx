import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Svg, { Circle, Text as SvgText } from "react-native-svg";
import { todayKey } from "@/lib/economy";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import type { Habit, HabitCategory } from "@/lib/types";

const CATEGORY_META: Record<HabitCategory, { label: string; color: string; icon: string; desc: string }> = {
  sleep:    { label: "Sleep",    color: "#818cf8", icon: "moon",     desc: "Rest & recovery" },
  work:     { label: "Work",     color: "#2563eb", icon: "cpu",      desc: "Deep work & study" },
  health:   { label: "Health",   color: "#22c55e", icon: "activity", desc: "Exercise & wellness" },
  personal: { label: "Personal", color: "#a855f7", icon: "user",     desc: "Growth & hobbies" },
  custom:   { label: "Custom",   color: "#f97316", icon: "star",     desc: "Everything else" },
};

const HABIT_COLORS = ["#2563eb", "#22c55e", "#f97316", "#a855f7", "#ec4899", "#818cf8", "#fbbf24", "#14b8a6"];

export default function TimelineScreen() {
  const colors = useColors();
  const { habits, addHabit, removeHabit, toggleHabitToday } = useAmadeus();
  const [show, setShow] = useState(false);
  const [selectedCat, setSelectedCat] = useState<HabitCategory | "all">("all");
  const [tappedHabit, setTappedHabit] = useState<Habit | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(i);
  }, []);

  const filtered = useMemo(() =>
    selectedCat === "all" ? habits : habits.filter((h) => (h.category ?? "work") === selectedCat),
    [habits, selectedCat]
  );

  // Group by category for rings
  const grouped = useMemo(() => {
    const g: Record<HabitCategory, Habit[]> = { sleep: [], work: [], health: [], personal: [], custom: [] };
    for (const h of habits) g[h.category ?? "work"].push(h);
    return g;
  }, [habits]);

  const totalToday = habits.length;
  const doneToday = habits.filter((h) => h.lastCompleted === todayKey()).length;
  const overallPct = totalToday > 0 ? doneToday / totalToday : 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 100 }}>

      {/* Header */}
      <View style={{ padding: 20, paddingTop: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View>
          <Text style={{ color: colors.foreground, fontSize: 26, fontFamily: "Inter_700Bold" }}>Habit Rings</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 2 }}>
            {now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}
          </Text>
        </View>
        <Pressable
          onPress={() => setShow(true)}
          style={{ backgroundColor: colors.primary, borderRadius: 14, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10 }}
        >
          <Feather name="plus" size={18} color="#fff" />
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Habit</Text>
        </Pressable>
      </View>

      {/* Overall ring + daily summary */}
      <View style={{ alignItems: "center", paddingVertical: 8 }}>
        <OverallRing pct={overallPct} done={doneToday} total={totalToday} colors={colors} now={now} />
      </View>

      {/* Category ring grid */}
      {habits.length > 0 && (
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 12 }}>
            CATEGORY PROGRESS
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {(Object.entries(CATEGORY_META) as [HabitCategory, typeof CATEGORY_META[HabitCategory]][]).map(([cat, meta]) => {
              const catHabits = grouped[cat];
              if (catHabits.length === 0) return null;
              const catDone = catHabits.filter((h) => h.lastCompleted === todayKey()).length;
              const pct = catHabits.length > 0 ? catDone / catHabits.length : 0;
              const active = selectedCat === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCat(active ? "all" : cat)}
                  style={{
                    backgroundColor: active ? meta.color + "20" : colors.card,
                    borderRadius: 16, borderWidth: 1,
                    borderColor: active ? meta.color : colors.border,
                    padding: 14, alignItems: "center", gap: 8,
                    width: "30%", flexGrow: 1,
                  }}
                >
                  <MiniRing pct={pct} color={meta.color} size={52} stroke={6} />
                  <Text style={{ color: meta.color, fontFamily: "Inter_700Bold", fontSize: 14 }}>
                    {catDone}/{catHabits.length}
                  </Text>
                  <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>{meta.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Habit list */}
      <View style={{ paddingHorizontal: 20, gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 }}>
            {selectedCat === "all" ? "ALL HABITS" : `${CATEGORY_META[selectedCat].label.toUpperCase()} HABITS`}
          </Text>
          {selectedCat !== "all" && (
            <Pressable onPress={() => setSelectedCat("all")}>
              <Text style={{ color: colors.primary, fontSize: 13 }}>Show all</Text>
            </Pressable>
          )}
        </View>

        {filtered.length === 0 ? (
          <View style={{ alignItems: "center", gap: 10, paddingVertical: 48 }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
              <Feather name="repeat" size={26} color={colors.mutedForeground} />
            </View>
            <Text style={{ color: colors.foreground, fontSize: 17, fontFamily: "Inter_600SemiBold" }}>No habits yet</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 14, textAlign: "center", lineHeight: 20 }}>
              Add recurring habits to track your daily consistency.
            </Text>
          </View>
        ) : (
          filtered.map((h) => (
            <HabitRow key={h.id} habit={h} onToggle={() => toggleHabitToday(h.id)} onDelete={() => removeHabit(h.id)} onTap={() => setTappedHabit(h)} />
          ))
        )}
      </View>

      <NewHabitModal visible={show} onClose={() => setShow(false)} onSubmit={addHabit} />

      {/* Habit detail */}
      <Modal visible={!!tappedHabit} animationType="fade" transparent onRequestClose={() => setTappedHabit(null)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 24 }} onPress={() => setTappedHabit(null)}>
          {tappedHabit && (
            <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: colors.card, borderRadius: 20, padding: 24, gap: 16, borderWidth: 1, borderColor: tappedHabit.color + "60" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: tappedHabit.color }} />
                <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold", flex: 1 }}>{tappedHabit.title}</Text>
              </View>

              <View style={{ flexDirection: "row", gap: 12 }}>
                <StatBubble label="STREAK" value={`${tappedHabit.streak}`} color={tappedHabit.color} />
                <StatBubble label="REWARD" value={`+${tappedHabit.reward}t`} color={colors.primary} />
                <StatBubble label="TODAY" value={tappedHabit.lastCompleted === todayKey() ? "DONE" : "OPEN"} color={tappedHabit.lastCompleted === todayKey() ? "#22c55e" : "#6b7280"} />
              </View>

              <View style={{ gap: 6 }}>
                <InfoRow label="Category" value={CATEGORY_META[tappedHabit.category ?? "work"].label} />
                <InfoRow label="Schedule" value={`${tappedHabit.start}–${tappedHabit.end}`} />
                <InfoRow label="Days" value={["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].filter((_, i) => tappedHabit.weekdays.includes(i)).join(", ")} />
              </View>

              <Pressable
                onPress={() => setTappedHabit(null)}
                style={{ backgroundColor: colors.secondary, borderRadius: 12, paddingVertical: 14, alignItems: "center" }}
              >
                <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Close</Text>
              </Pressable>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function OverallRing({ pct, done, total, colors, now }: { pct: number; done: number; total: number; colors: any; now: Date }) {
  const SIZE = 200;
  const STROKE = 16;
  const R = (SIZE - STROKE) / 2;
  const CIRC = 2 * Math.PI * R;
  const dash = CIRC * (1 - pct);
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <View style={{ alignItems: "center", gap: 4 }}>
      <View style={{ position: "relative", alignItems: "center", justifyContent: "center" }}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.border} strokeWidth={STROKE} fill={colors.card} />
          <Circle
            cx={SIZE / 2} cy={SIZE / 2} r={R}
            stroke={pct === 1 ? "#22c55e" : colors.primary}
            strokeWidth={STROKE} fill="none"
            strokeDasharray={`${CIRC}`}
            strokeDashoffset={dash}
            strokeLinecap="round"
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
          <SvgText x={SIZE / 2} y={SIZE / 2 - 14} textAnchor="middle" fill={colors.foreground} fontSize={34} fontWeight="700">
            {Math.round(pct * 100)}%
          </SvgText>
          <SvgText x={SIZE / 2} y={SIZE / 2 + 10} textAnchor="middle" fill={colors.mutedForeground} fontSize={14}>
            {done}/{total} done
          </SvgText>
          <SvgText x={SIZE / 2} y={SIZE / 2 + 28} textAnchor="middle" fill={colors.mutedForeground} fontSize={12}>
            {timeStr}
          </SvgText>
        </Svg>
      </View>
      <Text style={{ color: pct === 1 ? "#22c55e" : colors.mutedForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" }}>
        {total === 0 ? "No habits tracked" : pct === 1 ? "All habits complete! 🎉" : `${total - done} habit${total - done !== 1 ? "s" : ""} remaining`}
      </Text>
    </View>
  );
}

function MiniRing({ pct, color, size, stroke }: { pct: number; color: string; size: number; stroke: number }) {
  const R = (size - stroke) / 2;
  const CIRC = 2 * Math.PI * R;
  const dash = CIRC * (1 - pct);
  const bg = "#1e293b";
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={R} stroke={bg} strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2} cy={size / 2} r={R}
        stroke={color} strokeWidth={stroke} fill="none"
        strokeDasharray={`${CIRC}`}
        strokeDashoffset={pct > 0 ? dash : CIRC}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

function HabitRow({ habit, onToggle, onDelete, onTap }: { habit: Habit; onToggle: () => void; onDelete: () => void; onTap: () => void }) {
  const colors = useColors();
  const cat = (habit.category ?? "work") as HabitCategory;
  const meta = CATEGORY_META[cat];
  const done = habit.lastCompleted === todayKey();

  return (
    <Pressable
      onPress={onTap}
      style={{
        backgroundColor: colors.card, borderRadius: 16, borderWidth: 1,
        borderColor: done ? habit.color + "50" : colors.border,
        padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
      }}
    >
      <View style={{ width: 5, height: 44, borderRadius: 3, backgroundColor: habit.color }} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: done ? colors.mutedForeground : colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15, textDecorationLine: done ? "line-through" : "none" }}>
          {habit.title}
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
          {habit.start}–{habit.end} · {meta.label} · streak {habit.streak}
        </Text>
      </View>
      <Text style={{ color: meta.color, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>+{habit.reward}t</Text>
      <Pressable onPress={onToggle} style={{ padding: 6 }}>
        <Feather name={done ? "check-circle" : "circle"} size={24} color={done ? "#22c55e" : colors.mutedForeground} />
      </Pressable>
      <Pressable onPress={onDelete} style={{ padding: 6 }}>
        <Feather name="trash-2" size={16} color={colors.mutedForeground} />
      </Pressable>
    </Pressable>
  );
}

function StatBubble({ label, value, color }: { label: string; value: string; color: string }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: color + "15", borderRadius: 12, padding: 12, alignItems: "center", gap: 4 }}>
      <Text style={{ color, fontSize: 20, fontFamily: "Inter_700Bold" }}>{value}</Text>
      <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>{label}</Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_500Medium" }}>{value}</Text>
    </View>
  );
}

function NewHabitModal({ visible, onClose, onSubmit }: {
  visible: boolean; onClose: () => void;
  onSubmit: (h: Omit<Habit, "id" | "streak">) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("09:00");
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [reward, setReward] = useState("10");
  const [category, setCategory] = useState<HabitCategory>("work");
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);

  const toggle = (d: number) => setWeekdays((p) => p.includes(d) ? p.filter((x) => x !== d) : [...p, d]);

  const submit = () => {
    if (!title.trim()) return;
    const meta = CATEGORY_META[category];
    onSubmit({ title: title.trim(), start, end, color, weekdays, reward: Number(reward) || 5, category, ring: (["sleep","work","health","personal","custom"].indexOf(category) + 1) as any });
    setTitle(""); setStart("08:00"); setEnd("09:00"); setColor(HABIT_COLORS[0]); setReward("10"); setCategory("work");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 24, gap: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>New Habit</Text>
          <Pressable onPress={onClose} style={{ padding: 4 }}><Feather name="x" size={24} color={colors.foreground} /></Pressable>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>Habit Title</Text>
          <TextInput
            value={title} onChangeText={setTitle} placeholder="Study, Workout, Read..."
            placeholderTextColor={colors.mutedForeground}
            style={{ backgroundColor: colors.card, borderRadius: 12, color: colors.foreground, paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, borderWidth: 1, borderColor: colors.border }}
          />
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>Start</Text>
            <TextInput value={start} onChangeText={setStart} placeholder="08:00" placeholderTextColor={colors.mutedForeground}
              style={{ backgroundColor: colors.card, borderRadius: 12, color: colors.foreground, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, borderWidth: 1, borderColor: colors.border }} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>End</Text>
            <TextInput value={end} onChangeText={setEnd} placeholder="09:00" placeholderTextColor={colors.mutedForeground}
              style={{ backgroundColor: colors.card, borderRadius: 12, color: colors.foreground, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, borderWidth: 1, borderColor: colors.border }} />
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>Reward (tokens)</Text>
          <TextInput value={reward} onChangeText={setReward} keyboardType="numeric" placeholderTextColor={colors.mutedForeground}
            style={{ backgroundColor: colors.card, borderRadius: 12, color: colors.foreground, paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, borderWidth: 1, borderColor: colors.border }} />
        </View>

        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>CATEGORY</Text>
          <View style={{ gap: 8 }}>
            {(Object.entries(CATEGORY_META) as [HabitCategory, typeof CATEGORY_META[HabitCategory]][]).map(([cat, meta]) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14,
                  backgroundColor: category === cat ? meta.color + "20" : colors.card,
                  borderWidth: 1, borderColor: category === cat ? meta.color : colors.border,
                }}
              >
                <Feather name={meta.icon as any} size={20} color={meta.color} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>{meta.label}</Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{meta.desc}</Text>
                </View>
                {category === cat && <Feather name="check-circle" size={20} color={meta.color} />}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>COLOR</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {HABIT_COLORS.map((c) => (
              <Pressable key={c} onPress={() => setColor(c)}
                style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, borderWidth: color === c ? 3 : 0, borderColor: "#fff" }} />
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>ACTIVE DAYS</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {["S","M","T","W","T","F","S"].map((d, i) => (
              <Pressable
                key={i}
                onPress={() => toggle(i)}
                style={{
                  flex: 1, aspectRatio: 1, borderRadius: 100, alignItems: "center", justifyContent: "center",
                  backgroundColor: weekdays.includes(i) ? colors.primary : colors.card,
                  borderWidth: 1, borderColor: weekdays.includes(i) ? colors.primary : colors.border,
                }}
              >
                <Text style={{ color: weekdays.includes(i) ? "#fff" : colors.mutedForeground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>{d}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable onPress={submit} style={{ backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 }}>Add Habit</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}
