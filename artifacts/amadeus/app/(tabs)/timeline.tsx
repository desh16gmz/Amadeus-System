import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { todayKey } from "@/lib/economy";

import { Card, Empty, FieldInput, Pill, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import type { Habit, HabitCategory, HabitRing } from "@/lib/types";

const HABIT_COLORS = ["#e63946", "#fbbf24", "#4ade80", "#60a5fa", "#a855f7", "#f97316", "#ec4899"];

const CATEGORY_META: Record<HabitCategory, { label: string; ring: HabitRing; color: string; icon: string }> = {
  sleep:    { label: "Sleep",    ring: 1, color: "#1e3a5f", icon: "moon" },
  work:     { label: "Work",     ring: 2, color: "#2563eb", icon: "cpu" },
  health:   { label: "Health",   ring: 3, color: "#16a34a", icon: "activity" },
  personal: { label: "Personal", ring: 4, color: "#7c3aed", icon: "user" },
  custom:   { label: "Custom",   ring: 5, color: "#ea580c", icon: "star" },
};

const RING_RADII: Record<HabitRing, number> = { 1: 58, 2: 78, 3: 98, 4: 118, 5: 138 };
const RING_WIDTH = 16;
const CLOCK_SIZE = 340;
const CX = CLOCK_SIZE / 2;
const CY = CLOCK_SIZE / 2;

function toMin(s: string) {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

function arcPath(startMin: number, endMin: number, r: number, thickness: number, cx: number, cy: number): string {
  const total = 1440;
  let end = endMin;
  if (end <= startMin) end += total;
  const a0 = (startMin / total) * Math.PI * 2 - Math.PI / 2;
  const a1 = (end / total) * Math.PI * 2 - Math.PI / 2;
  const r1 = r;
  const r2 = r - thickness;
  const x1 = cx + Math.cos(a0) * r1;
  const y1 = cy + Math.sin(a0) * r1;
  const x2 = cx + Math.cos(a1) * r1;
  const y2 = cy + Math.sin(a1) * r1;
  const x3 = cx + Math.cos(a1) * r2;
  const y3 = cy + Math.sin(a1) * r2;
  const x4 = cx + Math.cos(a0) * r2;
  const y4 = cy + Math.sin(a0) * r2;
  const large = (end - startMin) > 720 ? 1 : 0;
  return `M ${x1} ${y1} A ${r1} ${r1} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r2} ${r2} 0 ${large} 0 ${x4} ${y4} Z`;
}

export default function TimelineScreen() {
  const colors = useColors();
  const { habits, addHabit, removeHabit, toggleHabitToday } = useAmadeus();
  const [show, setShow] = useState(false);
  const [now, setNow] = useState(new Date());
  const [selectedCat, setSelectedCat] = useState<HabitCategory | "all">("all");
  const [tappedHabit, setTappedHabit] = useState<Habit | null>(null);

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(i);
  }, []);

  const filtered = useMemo(() =>
    selectedCat === "all" ? habits : habits.filter((h) => (h.category ?? "work") === selectedCat),
    [habits, selectedCat]
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader
        title="Habit Ring Clock"
        subtitle="24-hour modular ring system. Each ring is a category."
        right={<PrimaryButton label="Habit" icon="plus" onPress={() => setShow(true)} />}
      />

      {/* Ring legend */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        {(Object.entries(CATEGORY_META) as [HabitCategory, typeof CATEGORY_META[HabitCategory]][]).map(([cat, meta]) => (
          <Pressable
            key={cat}
            onPress={() => setSelectedCat((c) => c === cat ? "all" : cat)}
            style={{
              flexDirection: "row", alignItems: "center", gap: 4,
              backgroundColor: selectedCat === cat ? meta.color + "30" : colors.card,
              borderColor: selectedCat === cat ? meta.color : colors.border,
              borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
            }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: meta.color }} />
            <Text style={{ color: selectedCat === cat ? meta.color : colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium" }}>
              {meta.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={{ alignItems: "center", marginVertical: 4 }}>
        <MultiRingClock habits={habits} now={now} onTapHabit={setTappedHabit} />
      </View>

      {/* Habit list */}
      <View style={{ marginTop: 12, gap: 10 }}>
        {filtered.length === 0 ? (
          <Empty title="No habits yet" hint="Add a recurring time-block. Color-coded on each ring." icon="repeat" />
        ) : (
          filtered.map((h) => (
            <HabitRow
              key={h.id}
              habit={h}
              onToggle={() => toggleHabitToday(h.id)}
              onDelete={() => removeHabit(h.id)}
              onTap={() => setTappedHabit(h)}
            />
          ))
        )}
      </View>

      <NewHabitModal visible={show} onClose={() => setShow(false)} onSubmit={addHabit} />

      {/* Habit detail popup */}
      <Modal visible={!!tappedHabit} animationType="fade" transparent onRequestClose={() => setTappedHabit(null)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 24 }} onPress={() => setTappedHabit(null)}>
          {tappedHabit && (
            <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: colors.card, borderRadius: 16, padding: 20, gap: 12, borderWidth: 1, borderColor: colors.border }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: tappedHabit.color }} />
                <Text style={{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_700Bold", flex: 1 }}>{tappedHabit.title}</Text>
              </View>
              <Text style={{ color: colors.mutedForeground }}>{tappedHabit.start}–{tappedHabit.end}</Text>
              <View style={{ flexDirection: "row", gap: 16 }}>
                <View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>STREAK</Text>
                  <Text style={{ color: colors.primary, fontSize: 24, fontFamily: "Inter_700Bold" }}>{tappedHabit.streak}</Text>
                </View>
                <View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>REWARD</Text>
                  <Text style={{ color: colors.foreground, fontSize: 24, fontFamily: "Inter_700Bold" }}>+{tappedHabit.reward}t</Text>
                </View>
                <View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>RING</Text>
                  <Text style={{ color: colors.foreground, fontSize: 24, fontFamily: "Inter_700Bold" }}>{CATEGORY_META[tappedHabit.category ?? "work"].label}</Text>
                </View>
              </View>
              <PrimaryButton label="Close" onPress={() => setTappedHabit(null)} variant="ghost" />
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function MultiRingClock({ habits, now, onTapHabit }: { habits: Habit[]; now: Date; onTapHabit: (h: Habit) => void }) {
  const colors = useColors();
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const angleNow = (minutesNow / 1440) * Math.PI * 2 - Math.PI / 2;
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dayStr = now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

  return (
    <Svg width={CLOCK_SIZE} height={CLOCK_SIZE}>
      {/* Dark background circle */}
      <Circle cx={CX} cy={CY} r={CLOCK_SIZE / 2 - 2} fill="#050510" />

      {/* Ring guide circles */}
      {([1, 2, 3, 4, 5] as HabitRing[]).map((ring) => {
        const r = RING_RADII[ring];
        const meta = Object.values(CATEGORY_META).find((m) => m.ring === ring)!;
        return (
          <G key={ring}>
            <Circle cx={CX} cy={CY} r={r} fill="none" stroke={meta.color} strokeWidth={0.5} strokeOpacity={0.2} />
            <Circle cx={CX} cy={CY} r={r - RING_WIDTH} fill="none" stroke={meta.color} strokeWidth={0.5} strokeOpacity={0.12} />
          </G>
        );
      })}

      {/* Hour ticks (on outermost ring) */}
      {Array.from({ length: 24 }).map((_, i) => {
        const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
        const outerR = 155;
        const x1 = CX + Math.cos(a) * outerR;
        const y1 = CY + Math.sin(a) * outerR;
        const x2 = CX + Math.cos(a) * (outerR - (i % 6 === 0 ? 12 : 6));
        const y2 = CY + Math.sin(a) * (outerR - (i % 6 === 0 ? 12 : 6));
        return (
          <G key={i}>
            <Line x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={colors.mutedForeground + "80"} strokeWidth={i % 6 === 0 ? 1.5 : 0.5} />
            {i % 6 === 0 && (
              <SvgText
                x={CX + Math.cos(a) * 163}
                y={CY + Math.sin(a) * 163 + 4}
                fill={colors.mutedForeground}
                fontSize={9} textAnchor="middle"
              >
                {String(i).padStart(2, "0")}
              </SvgText>
            )}
          </G>
        );
      })}

      {/* Habit arcs per ring */}
      {habits.map((h) => {
        const cat = (h.category ?? "work") as HabitCategory;
        const ring = h.ring ?? CATEGORY_META[cat].ring;
        const r = RING_RADII[ring];
        const sm = toMin(h.start);
        const em = toMin(h.end);
        const isNow = minutesNow >= sm && minutesNow < em;
        return (
          <Path
            key={h.id}
            d={arcPath(sm, em, r, RING_WIDTH, CX, CY)}
            fill={h.color}
            fillOpacity={isNow ? 1 : 0.65}
            onPress={() => onTapHabit(h)}
          />
        );
      })}

      {/* Now hand */}
      <Line
        x1={CX} y1={CY}
        x2={CX + Math.cos(angleNow) * 138}
        y2={CY + Math.sin(angleNow) * 138}
        stroke={colors.primary} strokeWidth={2.5}
        strokeLinecap="round"
      />
      {/* Seconds sweep (visual only, updates every 30s) */}
      <Line
        x1={CX} y1={CY}
        x2={CX + Math.cos(angleNow) * 50}
        y2={CY + Math.sin(angleNow) * 50}
        stroke={colors.primary + "60"} strokeWidth={1}
      />
      <Circle cx={CX} cy={CY} r={6} fill={colors.primary} />
      <Circle cx={CX} cy={CY} r={3} fill="#050510" />

      {/* Center time */}
      <SvgText x={CX} y={CY - 10} textAnchor="middle" fill={colors.foreground} fontSize={20} fontWeight="700">
        {timeStr}
      </SvgText>
      <SvgText x={CX} y={CY + 12} textAnchor="middle" fill={colors.mutedForeground} fontSize={10}>
        {dayStr}
      </SvgText>
    </Svg>
  );
}

function HabitRow({ habit, onToggle, onDelete, onTap }: { habit: Habit; onToggle: () => void; onDelete: () => void; onTap: () => void }) {
  const colors = useColors();
  const cat = (habit.category ?? "work") as HabitCategory;
  const meta = CATEGORY_META[cat];
  const done = habit.lastCompleted === todayKey();
  return (
    <Card>
      <Pressable onPress={onTap}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 10, height: 36, borderRadius: 4, backgroundColor: habit.color }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{habit.title}</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
              {habit.start}–{habit.end} · {meta.label} Ring {meta.ring} · streak {habit.streak} · +{habit.reward} TKN
            </Text>
          </View>
          <Pressable onPress={onToggle} style={{ padding: 8 }}>
            <Feather name={done ? "check-circle" : "circle"} size={20} color={done ? colors.success : colors.mutedForeground} />
          </Pressable>
          <Pressable onPress={onDelete} style={{ padding: 8 }}>
            <Feather name="trash-2" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </Pressable>
    </Card>
  );
}

function NewHabitModal({ visible, onClose, onSubmit }: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (h: Omit<Habit, "id" | "streak">) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("16:00");
  const [end, setEnd] = useState("17:00");
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [reward, setReward] = useState("10");
  const [category, setCategory] = useState<HabitCategory>("work");
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);

  const toggle = (d: number) => setWeekdays((p) => p.includes(d) ? p.filter((x) => x !== d) : [...p, d]);

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(), start, end, color, weekdays,
      reward: Number(reward) || 5, category, ring: CATEGORY_META[category].ring,
    });
    setTitle(""); setStart("16:00"); setEnd("17:00"); setColor(HABIT_COLORS[0]); setReward("10"); setCategory("work");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>New Habit</Text>
          <Pressable onPress={onClose}><Feather name="x" size={22} color={colors.foreground} /></Pressable>
        </View>
        <FieldInput label="Title" value={title} onChangeText={setTitle} placeholder="Study, Workout, Read..." />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}><FieldInput label="Start (HH:MM)" value={start} onChangeText={setStart} /></View>
          <View style={{ flex: 1 }}><FieldInput label="End (HH:MM)" value={end} onChangeText={setEnd} /></View>
        </View>
        <FieldInput label="Reward (tokens)" value={reward} onChangeText={setReward} keyboardType="numeric" />

        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 6 }}>CATEGORY (RING)</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(Object.entries(CATEGORY_META) as [HabitCategory, typeof CATEGORY_META[HabitCategory]][]).map(([cat, meta]) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 4,
                  backgroundColor: category === cat ? meta.color + "30" : colors.card,
                  borderColor: category === cat ? meta.color : colors.border,
                  borderWidth: category === cat ? 2 : 1, borderRadius: 20,
                  paddingHorizontal: 10, paddingVertical: 6,
                }}
              >
                <Text style={{ color: category === cat ? meta.color : colors.mutedForeground, fontSize: 12 }}>
                  Ring {meta.ring} · {meta.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 6 }}>COLOR</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {HABIT_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c, borderWidth: color === c ? 3 : 0, borderColor: colors.foreground }}
              />
            ))}
          </View>
        </View>

        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 6 }}>DAYS</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <Pill key={d} label={["S", "M", "T", "W", "T", "F", "S"][d]} active={weekdays.includes(d)} onPress={() => toggle(d)} />
            ))}
          </View>
        </View>

        <PrimaryButton label="Add habit" icon="plus" onPress={submit} />
      </ScrollView>
    </Modal>
  );
}
