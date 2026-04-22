import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useColors } from "@/hooks/useColors";
import { uid } from "@/lib/storage";

interface Stroke {
  id: string;
  d: string;
  color: string;
  width: number;
}

const KEY = "amadeus.board.v1";

const COLORS = ["#f5f5f7", "#e63946", "#fbbf24", "#4ade80", "#60a5fa", "#a855f7"];
const WIDTHS = [2, 4, 8];

export default function BoardScreen() {
  const colors = useColors();
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(WIDTHS[1]);
  const current = useRef<Stroke | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v) {
        try { setStrokes(JSON.parse(v)); } catch { /* ignore */ }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(strokes));
  }, [strokes]);

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        current.current = {
          id: uid(),
          d: `M ${locationX} ${locationY}`,
          color,
          width,
        };
        setTick((t) => t + 1);
      },
      onPanResponderMove: (e) => {
        if (!current.current) return;
        const { locationX, locationY } = e.nativeEvent;
        current.current = { ...current.current, d: `${current.current.d} L ${locationX} ${locationY}` };
        setTick((t) => t + 1);
      },
      onPanResponderRelease: () => {
        if (current.current) {
          const finished = current.current;
          setStrokes((p) => [...p, finished]);
          current.current = null;
          setTick((t) => t + 1);
        }
      },
    })
  ).current;

  const undo = () => setStrokes((p) => p.slice(0, -1));
  const clear = () => setStrokes([]);

  return (
    <>
      <Stack.Screen options={{ title: "Whiteboard" }} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.toolbar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: c,
                borderWidth: color === c ? 2 : 0,
                borderColor: colors.foreground,
              }}
            />
          ))}
          <View style={{ width: 1, height: 18, backgroundColor: colors.border, marginHorizontal: 4 }} />
          {WIDTHS.map((w) => (
            <Pressable
              key={w}
              onPress={() => setWidth(w)}
              style={{
                width: 28,
                height: 28,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: width === w ? colors.accent : "transparent",
                borderRadius: 8,
              }}
            >
              <View style={{ width: w * 2, height: w * 2, borderRadius: w, backgroundColor: colors.foreground }} />
            </Pressable>
          ))}
          <View style={{ flex: 1 }} />
          <Pressable onPress={undo} style={{ padding: 6 }}>
            <Feather name="rotate-ccw" size={18} color={colors.foreground} />
          </Pressable>
          <Pressable onPress={clear} style={{ padding: 6 }}>
            <Feather name="trash-2" size={18} color={colors.destructive} />
          </Pressable>
        </View>

        <View {...responder.panHandlers} style={{ flex: 1, backgroundColor: colors.background }}>
          <Svg style={StyleSheet.absoluteFillObject}>
            {strokes.map((s) => (
              <Path key={s.id} d={s.d} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {current.current ? (
              <Path
                key={`live-${tick}`}
                d={current.current.d}
                stroke={current.current.color}
                strokeWidth={current.current.width}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </Svg>
          {strokes.length === 0 && !current.current ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.mutedForeground }}>Draw anywhere.</Text>
            </View>
          ) : null}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
});
