import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props {
  active: boolean;
  level: number; // 0..1
  bars?: number;
  height?: number;
}

export function VoiceGraph({ active, level, bars = 28, height = 36 }: Props) {
  const colors = useColors();
  const [seed, setSeed] = useState(0);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (active) {
      interval.current = setInterval(() => setSeed((s) => s + 1), 70);
    } else {
      if (interval.current) clearInterval(interval.current);
      interval.current = null;
    }
    return () => {
      if (interval.current) clearInterval(interval.current);
    };
  }, [active]);

  const arr = new Array(bars).fill(0).map((_, i) => {
    const base = active ? 0.25 + Math.abs(Math.sin((i + seed) * 0.6)) * level : 0.08;
    const wobble = active ? (Math.random() * 0.3 - 0.15) * level : 0;
    const v = Math.max(0.05, Math.min(1, base + wobble));
    return v;
  });

  return (
    <View style={[styles.row, { height }]}>
      {arr.map((v, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            marginHorizontal: 1,
            height: `${v * 100}%`,
            backgroundColor: active ? colors.primary : colors.border,
            borderRadius: 2,
            opacity: active ? 0.85 : 0.4,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    width: "100%",
  },
});
