import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";

import { Card, Empty, FieldInput, Pill, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { Habit } from "@/lib/types";

const HABIT_COLORS = ["#e63946", "#fbbf24", "#4ade80", "#60a5fa", "#a855f7", "#f97316", "#ec4899"];

export default function TimelineScreen() {
  const colors = useColors();
  const { habits, addHabit, removeHabit, toggleHabitToday } = useAmadeus();
  const [show, setShow] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(i);
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader
        title="Daily Timeline"
        subtitle="24-hour habit clock. Now is highlighted."
        right={<PrimaryButton label="Habit" icon="plus" onPress={() => setShow(true)} />}
      />
      <View style={{ alignItems: "center", marginVertical: 8 }}>
        <ClockFace habits={habits} now={now} />
      </View>

      <View style={{ marginTop: 12, gap: 10 }}>
        {habits.length === 0 ? (
          <Empty title="No habits yet" hint="Add a recurring time-block. Color-coded on the clock." icon="repeat" />
        ) : (
          habits.map((h) => <HabitRow key={h.id} habit={h} onToggle={() => toggleHabitToday(h.id)} onDelete={() => removeHabit(h.id)} />)
        )}
      </View>

      <NewHabitModal visible={show} onClose={() => setShow(false)} onSubmit={addHabit} />
    </ScrollView>
  );
}

function HabitRow({ habit, onToggle, onDelete }: { habit: Habit; onToggle: () => void; onDelete: () => void }) {
  const colors = useColors();
  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 10, height: 36, borderRadius: 4, backgroundColor: habit.color }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{habit.title}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
            {habit.start}–{habit.end} · streak {habit.streak} · +{habit.reward} TKN
          </Text>
        </View>
        <Pressable onPress={onToggle} style={{ padding: 8 }}>
          <Feather name="check-circle" size={20} color={colors.success} />
        </Pressable>
        <Pressable onPress={onDelete} style={{ padding: 8 }}>
          <Feather name="trash-2" size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </Card>
  );
}

function ClockFace({ habits, now }: { habits: Habit[]; now: Date }) {
  const colors = useColors();
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const angleNow = (minutesNow / 1440) * Math.PI * 2 - Math.PI / 2;

  function arcPath(startMin: number, endMin: number, radius: number, thickness: number) {
    const a0 = (startMin / 1440) * Math.PI * 2 - Math.PI / 2;
    const a1 = (endMin / 1440) * Math.PI * 2 - Math.PI / 2;
    const r1 = radius;
    const r2 = radius - thickness;
    const x1 = cx + Math.cos(a0) * r1;
    const y1 = cy + Math.sin(a0) * r1;
    const x2 = cx + Math.cos(a1) * r1;
    const y2 = cy + Math.sin(a1) * r1;
    const x3 = cx + Math.cos(a1) * r2;
    const y3 = cy + Math.sin(a1) * r2;
    const x4 = cx + Math.cos(a0) * r2;
    const y4 = cy + Math.sin(a0) * r2;
    const large = endMin - startMin > 720 ? 1 : 0;
    return `M ${x1} ${y1} A ${r1} ${r1} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r2} ${r2} 0 ${large} 0 ${x4} ${y4} Z`;
  }

  function toMin(s: string) {
    const [h, m] = s.split(":").map((x) => Number(x));
    return h * 60 + m;
  }

  return (
    <Svg width={size} height={size}>
      <G>
        <Circle cx={cx} cy={cy} r={r} fill="none" stroke={colors.border} strokeWidth={1} />
        <Circle cx={cx} cy={cy} r={r - 30} fill="none" stroke={colors.border} strokeWidth={1} />
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
          const x1 = cx + Math.cos(a) * r;
          const y1 = cy + Math.sin(a) * r;
          const x2 = cx + Math.cos(a) * (r - 8);
          const y2 = cy + Math.sin(a) * (r - 8);
          return (
            <G key={i}>
              <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colors.mutedForeground} strokeWidth={i % 6 === 0 ? 1.5 : 0.5} />
              {i % 3 === 0 ? (
                <SvgText
                  x={cx + Math.cos(a) * (r + 12)}
                  y={cy + Math.sin(a) * (r + 12) + 4}
                  fill={colors.mutedForeground}
                  fontSize={9}
                  textAnchor="middle"
                >
                  {String(i).padStart(2, "0")}
                </SvgText>
              ) : null}
            </G>
          );
        })}
        {habits.map((h) => {
          const sm = toMin(h.start);
          const em = toMin(h.end);
          if (em <= sm) return null;
          return <Path key={h.id} d={arcPath(sm, em, r - 4, 24)} fill={h.color} fillOpacity={0.85} />;
        })}
        {/* Now hand */}
        <Line
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(angleNow) * (r - 4)}
          y2={cy + Math.sin(angleNow) * (r - 4)}
          stroke={colors.primary}
          strokeWidth={2}
        />
        <Circle cx={cx} cy={cy} r={4} fill={colors.primary} />
        <SvgText x={cx} y={cy + r + 32} textAnchor="middle" fill={colors.foreground} fontSize={14} fontWeight="600">
          {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </SvgText>
      </G>
    </Svg>
  );
}

function NewHabitModal({ visible, onClose, onSubmit }: { visible: boolean; onClose: () => void; onSubmit: (h: Omit<Habit, "id" | "streak">) => void }) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("16:00");
  const [end, setEnd] = useState("17:00");
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [reward, setReward] = useState("10");

  const days = useMemo(() => [0, 1, 2, 3, 4, 5, 6], []);
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);

  const toggle = (d: number) =>
    setWeekdays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), start, end, color, weekdays, reward: Number(reward) || 5 });
    setTitle(""); setStart("16:00"); setEnd("17:00"); setColor(HABIT_COLORS[0]); setReward("10");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>New Habit</Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        <FieldInput label="Title" value={title} onChangeText={setTitle} placeholder="Study, Workout, Read..." />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <FieldInput label="Start (HH:MM)" value={start} onChangeText={setStart} />
          </View>
          <View style={{ flex: 1 }}>
            <FieldInput label="End (HH:MM)" value={end} onChangeText={setEnd} />
          </View>
        </View>
        <FieldInput label="Reward (tokens)" value={reward} onChangeText={setReward} keyboardType="numeric" />
        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 6 }}>COLOR</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {HABIT_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: c,
                  borderWidth: color === c ? 3 : 0,
                  borderColor: colors.foreground,
                }}
              />
            ))}
          </View>
        </View>
        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 6 }}>DAYS</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {days.map((d) => (
              <Pill
                key={d}
                label={["S", "M", "T", "W", "T", "F", "S"][d]}
                active={weekdays.includes(d)}
                onPress={() => toggle(d)}
              />
            ))}
          </View>
        </View>
        <PrimaryButton label="Add habit" icon="plus" onPress={submit} />
      </View>
    </Modal>
  );
}
