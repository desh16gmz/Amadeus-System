import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert, Pressable, ScrollView, Text, TextInput, View, Vibration,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

const PRESETS = [
  { label: "5 min", minutes: 5, emoji: "⚡" },
  { label: "10 min", minutes: 10, emoji: "🎯" },
  { label: "25 min", minutes: 25, emoji: "🔬" },
  { label: "45 min", minutes: 45, emoji: "🧬" },
  { label: "60 min", minutes: 60, emoji: "🕐" },
  { label: "90 min", minutes: 90, emoji: "🌙" },
];

const KURISUISMS = [
  "The dopamine you'll get from finishing this session is scientifically justified.",
  "Focus isn't motivation. It's structure. Stop waiting to feel like it.",
  "Your prefrontal cortex needs this. Trust the neuroscience.",
  "One worldline at a time, Okabe. Don't fragment your attention.",
  "I'm watching the timer too. Don't embarrass yourself.",
  "SERN doesn't take breaks either. Just saying.",
  "Pomodoro technique is peer-reviewed. Even I approve.",
  "The timeline where you skip this session is the bad one.",
];

type Mode = "countdown" | "countup";

export default function TimerScreen() {
  const colors = useColors();
  const router = useRouter();
  const { tasks, economy } = useAmadeus();

  const [mode, setMode] = useState<Mode>("countdown");
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState("Focus Session");
  const [quote, setQuote] = useState(() => KURISUISMS[Math.floor(Math.random() * KURISUISMS.length)]);
  const [completed, setCompleted] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const remaining = mode === "countdown" ? Math.max(0, totalSeconds - elapsed) : elapsed;
  const progress = mode === "countdown"
    ? totalSeconds > 0 ? 1 - remaining / totalSeconds : 0
    : Math.min(1, elapsed / (totalSeconds || 1));

  const fmt = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
      : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const tick = useCallback(() => {
    setElapsed((e) => {
      const next = e + 1;
      if (mode === "countdown" && next >= totalSeconds) {
        clearInterval(intervalRef.current!);
        setRunning(false);
        setCompleted(true);
        Vibration.vibrate([0, 300, 200, 300, 200, 500]);
        setQuote(KURISUISMS[Math.floor(Math.random() * KURISUISMS.length)]);
        return totalSeconds;
      }
      return next;
    });
  }, [mode, totalSeconds]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, tick]);

  const start = () => { setCompleted(false); setRunning(true); };
  const pause = () => setRunning(false);
  const reset = () => { setRunning(false); setElapsed(0); setCompleted(false); };

  const applyPreset = (minutes: number) => {
    reset();
    setTotalSeconds(minutes * 60);
    setCustomMinutes("");
    setQuote(KURISUISMS[Math.floor(Math.random() * KURISUISMS.length)]);
  };

  const applyCustom = () => {
    const m = parseInt(customMinutes);
    if (isNaN(m) || m <= 0 || m > 240) { Alert.alert("Enter a valid duration (1–240 minutes)."); return; }
    applyPreset(m);
  };

  const SIZE = 260;
  const STROKE = 18;
  const R = (SIZE - STROKE) / 2;
  const CIRC = 2 * Math.PI * R;
  const dash = CIRC * (1 - progress);

  const ringColor = completed ? colors.success : running ? colors.primary : colors.mutedForeground;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View style={{ padding: 20, paddingTop: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8 }}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontSize: 24, fontFamily: "Inter_700Bold" }}>Timer</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 2 }}>Focus · Pomodoro · Count-up</Text>
        </View>
        <View style={{ backgroundColor: colors.accent + "20", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
          <Text style={{ color: colors.accentForeground, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>⚡ {economy.tokens}t</Text>
        </View>
      </View>

      {/* Mode toggle */}
      <View style={{ flexDirection: "row", marginHorizontal: 20, marginBottom: 20, backgroundColor: colors.card, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: colors.border }}>
        {(["countdown", "countup"] as Mode[]).map((m) => (
          <Pressable
            key={m}
            onPress={() => { if (m !== mode) { setMode(m); reset(); } }}
            style={{
              flex: 1, borderRadius: 10, paddingVertical: 12, alignItems: "center",
              backgroundColor: mode === m ? colors.primary : "transparent",
            }}
          >
            <Text style={{ color: mode === m ? "#fff" : colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>
              {m === "countdown" ? "⬇ Countdown" : "⬆ Count Up"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Ring */}
      <View style={{ alignItems: "center", marginVertical: 8 }}>
        <View style={{ position: "relative", alignItems: "center", justifyContent: "center" }}>
          <Svg width={SIZE} height={SIZE}>
            {/* Track */}
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.border} strokeWidth={STROKE} fill="none" />
            {/* Progress */}
            <Circle
              cx={SIZE / 2} cy={SIZE / 2} r={R}
              stroke={ringColor}
              strokeWidth={STROKE}
              fill="none"
              strokeDasharray={`${CIRC}`}
              strokeDashoffset={dash}
              strokeLinecap="round"
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          </Svg>
          <View style={{ position: "absolute", alignItems: "center", gap: 4 }}>
            {completed ? (
              <>
                <Text style={{ fontSize: 36 }}>✅</Text>
                <Text style={{ color: colors.success, fontSize: 20, fontFamily: "Inter_700Bold" }}>Done!</Text>
              </>
            ) : (
              <>
                <Text style={{ color: colors.foreground, fontSize: 42, fontFamily: "Inter_700Bold", letterSpacing: -1 }}>
                  {fmt(mode === "countdown" ? remaining : elapsed)}
                </Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>
                  {running ? (mode === "countdown" ? "remaining" : "elapsed") : "paused"}
                </Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Session label */}
      <View style={{ marginHorizontal: 20, marginBottom: 16 }}>
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="Session name..."
          placeholderTextColor={colors.mutedForeground}
          style={{
            backgroundColor: colors.card, borderRadius: 12, color: colors.foreground,
            paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, fontFamily: "Inter_500Medium",
            borderWidth: 1, borderColor: colors.border, textAlign: "center",
          }}
        />
      </View>

      {/* Controls */}
      <View style={{ flexDirection: "row", gap: 12, marginHorizontal: 20, marginBottom: 20 }}>
        <Pressable
          onPress={reset}
          style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}
        >
          <Feather name="refresh-ccw" size={22} color={colors.foreground} />
        </Pressable>

        <Pressable
          onPress={running ? pause : start}
          style={{
            flex: 1, height: 52, borderRadius: 26, backgroundColor: completed ? colors.success : colors.primary,
            alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8,
          }}
        >
          <Feather name={running ? "pause" : completed ? "refresh-ccw" : "play"} size={22} color="#fff" />
          <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 }}>
            {running ? "Pause" : completed ? "Restart" : "Start"}
          </Text>
        </Pressable>
      </View>

      {/* Presets */}
      <View style={{ marginHorizontal: 20, marginBottom: 8 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 10 }}>DURATION PRESETS</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {PRESETS.map((p) => {
            const active = totalSeconds === p.minutes * 60;
            return (
              <Pressable
                key={p.minutes}
                onPress={() => applyPreset(p.minutes)}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 6,
                  paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20,
                  backgroundColor: active ? colors.primary : colors.card,
                  borderWidth: 1, borderColor: active ? colors.primary : colors.border,
                }}
              >
                <Text style={{ fontSize: 14 }}>{p.emoji}</Text>
                <Text style={{ color: active ? "#fff" : colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Custom duration */}
      <View style={{ marginHorizontal: 20, marginBottom: 20, flexDirection: "row", gap: 10, alignItems: "center" }}>
        <TextInput
          value={customMinutes}
          onChangeText={setCustomMinutes}
          placeholder="Custom minutes..."
          placeholderTextColor={colors.mutedForeground}
          keyboardType="numeric"
          style={{
            flex: 1, backgroundColor: colors.card, borderRadius: 12, color: colors.foreground,
            paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border,
          }}
        />
        <Pressable
          onPress={applyCustom}
          style={{ backgroundColor: colors.secondary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: colors.border }}
        >
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Set</Text>
        </Pressable>
      </View>

      {/* Kurisu quote */}
      <View style={{ marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.primary + "30", padding: 16, gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 18 }}>🔬</Text>
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>AMADEUS</Text>
        </View>
        <Text style={{ color: colors.foreground, fontSize: 14, lineHeight: 22, fontStyle: "italic" }}>
          "{quote}"
        </Text>
        <Pressable onPress={() => setQuote(KURISUISMS[Math.floor(Math.random() * KURISUISMS.length)])}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>↻ New quote</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
