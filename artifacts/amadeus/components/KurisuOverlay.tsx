import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MarkdownText } from "@/components/MarkdownText";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

const SIZE = 64;

export function KurisuOverlay() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isStreaming, voiceLevel, chat, sendUser, abort, activeProvider, pfpUri, setPfpUri } = useAmadeus();
  const dim = Dimensions.get("window");

  // Idle breathing pulse + speaking pulse animations
  const idle = useRef(new Animated.Value(0)).current;
  const speak = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(idle, { toValue: 1, duration: 2200, useNativeDriver: false, easing: Easing.inOut(Easing.quad) }),
        Animated.timing(idle, { toValue: 0, duration: 2200, useNativeDriver: false, easing: Easing.inOut(Easing.quad) }),
      ])
    ).start();
  }, [idle]);

  useEffect(() => {
    if (isStreaming) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(speak, { toValue: 1, duration: 380, useNativeDriver: false }),
          Animated.timing(speak, { toValue: 0, duration: 380, useNativeDriver: false }),
        ])
      ).start();
    } else {
      speak.stopAnimation();
      Animated.timing(speak, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    }
  }, [isStreaming, speak]);

  const pickPfp = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]) {
        setPfpUri(result.assets[0].uri);
      }
    } catch {
      // ignore
    }
  };

  const pan = useRef(
    new Animated.ValueXY({ x: dim.width - SIZE - 16, y: dim.height * 0.55 })
  ).current;
  const [docked, setDocked] = useState<"left" | "right" | null>("right");
  const [peek, setPeek] = useState<string | null>(null);
  const [miniOpen, setMiniOpen] = useState(false);
  const [miniInput, setMiniInput] = useState("");
  const [didDrag, setDidDrag] = useState(false);
  const offset = useRef({ x: 0, y: 0 });

  // surface latest assistant or system "proactive" line briefly
  useEffect(() => {
    const last = [...chat].reverse().find((m) => m.role !== "user");
    if (!last || last.pending) return;
    setPeek(last.content.slice(0, 110));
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
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderGrant: () => {
        setDidDrag(false);
        offset.current = {
          // @ts-expect-error animated value internal
          x: pan.x._value,
          // @ts-expect-error animated value internal
          y: pan.y._value,
        };
        setDocked(null);
      },
      onPanResponderMove: (_e, g) => {
        if (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6) setDidDrag(true);
        pan.setValue({ x: offset.current.x + g.dx, y: offset.current.y + g.dy });
      },
      onPanResponderRelease: (_e, g) => {
        const finalX = offset.current.x + g.dx;
        const finalY = offset.current.y + g.dy;
        dock(finalX, finalY);
      },
    })
  ).current;

  const onTap = () => {
    if (didDrag) {
      setDidDrag(false);
      return;
    }
    setMiniOpen((v) => !v);
  };

  const sendMini = async () => {
    const t = miniInput.trim();
    if (!t) return;
    setMiniInput("");
    await sendUser(t);
  };

  const lastAssistant = [...chat].reverse().find((m) => m.role === "assistant");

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
              default: { boxShadow: isStreaming ? `0 0 16px ${colors.primary}` : "none" },
            }),
          },
        ]}
      >
        <Pressable
          onPress={onTap}
          onLongPress={() => router.push("/")}
          style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}
        >
          <Image
            source={pfpUri ? { uri: pfpUri } : require("../assets/images/kurisu.png")}
            style={{
              width: SIZE - 6,
              height: SIZE - 6,
              borderRadius: (SIZE - 6) / 2,
              opacity: docked ? 0.7 : 1,
            }}
            contentFit="cover"
            transition={200}
          />
          {/* idle breathing ring */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulse,
              {
                borderColor: colors.primary,
                opacity: idle.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.45] }),
                transform: [{ scale: idle.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }],
              },
            ]}
          />
          {isStreaming ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pulse,
                {
                  borderColor: colors.primary,
                  borderWidth: 2,
                  opacity: speak.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.95] }),
                  transform: [{ scale: speak.interpolate({ inputRange: [0, 1], outputRange: [1.05, 1.25] }) }],
                },
              ]}
            />
          ) : null}
        </Pressable>
      </Animated.View>

      {peek && !miniOpen ? (
        <View
          pointerEvents="none"
          style={[
            styles.peek,
            { top: Math.max(insets.top + 8, 60), backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={{ color: colors.primary, fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1 }}>
            KURISU
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 12, marginTop: 2 }} numberOfLines={3}>
            {peek}
          </Text>
        </View>
      ) : null}

      {miniOpen ? (
        <View
          style={[
            styles.mini,
            { backgroundColor: colors.card, borderColor: colors.border, top: insets.top + 12 },
          ]}
        >
          <View style={styles.miniHeader}>
            <View style={[styles.dot, { backgroundColor: isStreaming ? colors.primary : colors.success }]} />
            <Text style={{ color: colors.foreground, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>
              Kurisu · {isStreaming ? activeProvider?.toUpperCase() || "ROUTING" : "STANDBY"}
            </Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={pickPfp} style={{ padding: 6 }} hitSlop={6}>
              <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>Avatar</Text>
            </Pressable>
            {pfpUri ? (
              <Pressable onPress={() => setPfpUri(null)} style={{ padding: 6 }} hitSlop={6}>
                <Text style={{ color: colors.destructive, fontSize: 11 }}>Reset</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => router.push("/")} style={{ padding: 6 }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>Open</Text>
            </Pressable>
            <Pressable onPress={() => setMiniOpen(false)} style={{ padding: 6 }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>×</Text>
            </Pressable>
          </View>
          <View style={styles.miniBody}>
            {lastAssistant?.content ? (
              <MarkdownText
                text={lastAssistant.content.length > 320 ? lastAssistant.content.slice(0, 320) + "…" : lastAssistant.content}
                baseColor={colors.foreground}
                size={13}
              />
            ) : (
              <Text style={{ color: colors.foreground, fontSize: 13, lineHeight: 18 }}>
                AMADEUS link active. Speak.
              </Text>
            )}
          </View>
          <View style={[styles.miniInputRow, { borderTopColor: colors.border }]}>
            <TextInput
              value={miniInput}
              onChangeText={setMiniInput}
              placeholder="Quick message..."
              placeholderTextColor={colors.mutedForeground}
              style={{
                flex: 1,
                color: colors.foreground,
                backgroundColor: colors.input,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 8,
                fontSize: 13,
              }}
              onSubmitEditing={sendMini}
              returnKeyType="send"
            />
            {isStreaming ? (
              <Pressable onPress={abort} style={{ padding: 8 }}>
                <Text style={{ color: colors.destructive, fontSize: 12 }}>Stop</Text>
              </Pressable>
            ) : (
              <Pressable onPress={sendMini} style={{ padding: 8 }}>
                <Text style={{ color: colors.primary, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>Send</Text>
              </Pressable>
            )}
          </View>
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
    right: 96,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  mini: {
    position: "absolute",
    left: 16,
    right: 16,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  miniHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  miniBody: { paddingHorizontal: 12, paddingBottom: 10, minHeight: 40 },
  miniInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    gap: 4,
  },
});
