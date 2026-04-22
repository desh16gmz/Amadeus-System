import { Image } from "expo-image";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

const SIZE = 64;

export function KurisuOverlay() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isStreaming, voiceLevel, chat, pushSystem } = useAmadeus();
  const dim = Dimensions.get("window");

  const pan = useRef(
    new Animated.ValueXY({ x: dim.width - SIZE - 16, y: dim.height * 0.55 })
  ).current;
  const [docked, setDocked] = useState<"left" | "right" | null>("right");
  const [peek, setPeek] = useState<string | null>(null);
  const offset = useRef({ x: 0, y: 0 });

  // surface latest assistant or system "proactive" line briefly
  useEffect(() => {
    const last = [...chat].reverse().find((m) => m.role !== "user");
    if (!last) return;
    if (last.pending) return;
    setPeek(last.content.slice(0, 90));
    const t = setTimeout(() => setPeek(null), 4500);
    return () => clearTimeout(t);
  }, [chat]);

  const dock = (x: number, y: number) => {
    const w = Dimensions.get("window").width;
    const h = Dimensions.get("window").height;
    const targetX = x + SIZE / 2 < w / 2 ? -SIZE / 2 : w - SIZE / 2;
    const clampedY = Math.max(insets.top + 8, Math.min(h - SIZE - 100, y));
    setDocked(x + SIZE / 2 < w / 2 ? "left" : "right");
    Animated.spring(pan, {
      toValue: { x: targetX, y: clampedY },
      useNativeDriver: false,
      friction: 7,
    }).start();
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) =>
        Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
      onPanResponderGrant: () => {
        offset.current = {
          // @ts-expect-error animated value internal
          x: pan.x._value,
          // @ts-expect-error animated value internal
          y: pan.y._value,
        };
        setDocked(null);
      },
      onPanResponderMove: (_e, g) => {
        pan.setValue({ x: offset.current.x + g.dx, y: offset.current.y + g.dy });
      },
      onPanResponderRelease: (_e, g) => {
        const finalX = offset.current.x + g.dx;
        const finalY = offset.current.y + g.dy;
        dock(finalX, finalY);
      },
    })
  ).current;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFillObject}>
      <Animated.View
        {...responder.panHandlers}
        style={[
          styles.bubble,
          {
            transform: [{ translateX: pan.x }, { translateY: pan.y }],
            backgroundColor: colors.card,
            borderColor: isStreaming ? colors.primary : colors.border,
            borderRadius: docked ? SIZE : SIZE / 2,
            shadowColor: colors.primary,
            ...Platform.select({
              ios: { shadowOpacity: isStreaming ? 0.6 : 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
              android: { elevation: 8 },
              default: {},
            }),
          },
        ]}
      >
        <Pressable
          onPress={() => pushSystem("AMADEUS link active. Speak, Desh.")}
          style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}
        >
          <Image
            source={require("../assets/images/kurisu.png")}
            style={{
              width: SIZE - 6,
              height: SIZE - 6,
              borderRadius: (SIZE - 6) / 2,
              opacity: docked ? 0.7 : 1,
            }}
            contentFit="cover"
            transition={200}
          />
          {isStreaming ? (
            <View
              pointerEvents="none"
              style={[styles.pulse, { borderColor: colors.primary }]}
            />
          ) : null}
        </Pressable>
      </Animated.View>

      {peek ? (
        <View
          pointerEvents="none"
          style={[
            styles.peek,
            {
              top: Math.max(insets.top + 8, 60),
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={{ color: colors.foreground, fontSize: 12, fontFamily: "Inter_500Medium" }}>
            Kurisu
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={2}>
            {peek}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  pulse: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: SIZE,
    borderWidth: 1.5,
    opacity: 0.6,
  },
  peek: {
    position: "absolute",
    left: 16,
    right: 16,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
});
