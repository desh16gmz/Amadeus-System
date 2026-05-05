import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { Card, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import {
  colorForWorldline,
  formatDivergence,
  STEINS_GATE_DIVERGENCE,
  WORLDLINE_OPTIONS,
} from "@/lib/worldline";

export default function WorldlineScreen() {
  const colors = useColors();
  const router = useRouter();
  const { worldline, setWorldlineWish, completeOnboarding, economy } = useAmadeus();
  const [wish, setWish] = useState(worldline.wish);
  const [editingWish, setEditingWish] = useState(!worldline.wish);

  const pulseAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const wlColor = colorForWorldline(worldline.label);
  const progress = Math.min(1, worldline.divergence / STEINS_GATE_DIVERGENCE);
  const toSG = Math.max(0, STEINS_GATE_DIVERGENCE - worldline.divergence);
  const curWL = WORLDLINE_OPTIONS.find((w) => w.label === worldline.label) ?? WORLDLINE_OPTIONS[0];

  const digits = worldline.divergence.toFixed(6);
  const digitArray = digits.replace(".", "").split("");

  function saveWish() {
    if (wish.trim()) {
      setWorldlineWish(wish.trim());
      setEditingWish(false);
      if (!worldline.onboarded) completeOnboarding();
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader
        title="WORLDLINE TRACKER"
        subtitle="Reading Steiner active. Current divergence status."
      />

      {/* Divergence Meter */}
      <Card style={{ alignItems: "center", paddingVertical: 24, gap: 12 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 2 }}>DIVERGENCE READING</Text>

        {/* 7-decimal display */}
        <Animated.View
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            opacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
          }}
        >
          {digitArray.map((d, i) => (
            <Text
              key={i}
              style={{
                color: wlColor,
                fontSize: i === 0 ? 44 : 30,
                fontFamily: "Inter_700Bold",
                letterSpacing: i === 1 ? -2 : 0,
                ...(i === 1 ? { marginRight: 2 } : {}),
              }}
            >
              {i === 1 ? "." : ""}{d}
            </Text>
          ))}
          <Text style={{ color: wlColor, fontSize: 28, fontFamily: "Inter_700Bold" }}>%</Text>
        </Animated.View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: wlColor }} />
          <Text style={{ color: wlColor, fontSize: 16, fontFamily: "Inter_600SemiBold" }}>
            {worldline.label} Worldline
          </Text>
        </View>

        <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: "center" }}>
          {curWL.desc}
        </Text>

        {/* Progress to Steins;Gate */}
        <View style={{ width: "100%", gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
              Current: {formatDivergence(worldline.divergence)}
            </Text>
            <Text style={{ color: "#fbbf24", fontSize: 10 }}>
              Target: {formatDivergence(STEINS_GATE_DIVERGENCE)}
            </Text>
          </View>
          <View style={{ height: 10, backgroundColor: colors.border, borderRadius: 5 }}>
            <View
              style={{
                height: 10,
                backgroundColor: wlColor,
                borderRadius: 5,
                width: `${Math.round(progress * 100)}%`,
                shadowColor: wlColor,
                shadowOpacity: 0.6,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 0 },
              }}
            />
          </View>
          <Text style={{ color: colors.mutedForeground, fontSize: 10, textAlign: "center" }}>
            {toSG.toFixed(6)}% remaining to Steins;Gate
          </Text>
        </View>
      </Card>

      {/* Worldline options */}
      <SectionHeader title="Worldline Map" subtitle="Known readings across the divergence spectrum." />
      {WORLDLINE_OPTIONS.map((wl) => {
        const active = wl.label === worldline.label;
        return (
          <Card
            key={String(wl.label)}
            style={{
              marginBottom: 8,
              borderColor: active ? wl.color : colors.border,
              borderWidth: active ? 2 : 1,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: wl.color }} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ color: wl.color, fontSize: 20, fontFamily: "Inter_700Bold" }}>{wl.label}</Text>
                  <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>
                    {wl.value.toFixed(6)}%
                  </Text>
                  {active && (
                    <View style={{ backgroundColor: wl.color + "30", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                      <Text style={{ color: wl.color, fontSize: 10, fontFamily: "Inter_600SemiBold" }}>CURRENT</Text>
                    </View>
                  )}
                </View>
                <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }}>{wl.desc}</Text>
              </View>
            </View>
          </Card>
        );
      })}

      {/* Divergence shift table */}
      <SectionHeader title="Shift Values" subtitle="How actions alter the worldline." />
      <Card style={{ gap: 8 }}>
        {[
          ["Task C rank", "+0.001%"],
          ["Task B rank", "+0.003%"],
          ["Task A rank", "+0.007%"],
          ["Task S rank", "+0.010%"],
          ["Quest S rank", "+0.020%"],
          ["Mission SS rank", "+0.050%"],
          ["Mission SSS rank", "+0.100%"],
          ["SERN mission beaten", "+0.200%"],
          ["Failed task", "−0.005%"],
        ].map(([label, val]) => (
          <View key={label} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{label}</Text>
            <Text
              style={{
                color: val.startsWith("−") ? colors.destructive : colors.success,
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
              }}
            >
              {val}
            </Text>
          </View>
        ))}
      </Card>

      {/* Permanent wish */}
      <SectionHeader title="Reading Steiner" subtitle="Your one constant across all worldlines." />
      <Card>
        {editingWish ? (
          <View style={{ gap: 10 }}>
            <TextInput
              value={wish}
              onChangeText={setWish}
              placeholder="State your wish. One sentence."
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={{
                color: colors.foreground, fontSize: 14, lineHeight: 20,
                backgroundColor: colors.input, borderRadius: 10, padding: 12,
              }}
            />
            <PrimaryButton label="Lock it in" onPress={saveWish} />
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 10, letterSpacing: 0.8 }}>PERMANENT WISH</Text>
            <Text style={{ color: "#fbbf24", fontSize: 15, fontStyle: "italic", lineHeight: 22 }}>
              &ldquo;{worldline.wish}&rdquo;
            </Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
              Stored. Cannot be changed. Kurisu remembers.
            </Text>
          </View>
        )}
      </Card>
    </ScrollView>
  );
}
