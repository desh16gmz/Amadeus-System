import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";

import { Empty, SectionHeader } from "@/components/UI";
import { useColors } from "@/hooks/useColors";
import { LogEntry, LogLevel, clearLogs, getLogs, subscribeLogs } from "@/lib/ai/logs";

const LEVEL_COLOR: Record<LogLevel, string> = {
  info: "#60a5fa",
  success: "#4ade80",
  warn: "#fbbf24",
  error: "#ef4444",
};

const LEVEL_GLYPH: Record<LogLevel, keyof typeof import("@expo/vector-icons").Feather.glyphMap> = {
  info: "arrow-right",
  success: "check",
  warn: "alert-triangle",
  error: "x-octagon",
};

type FilterId = "all" | LogLevel;

export default function LogsScreen() {
  const colors = useColors();
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState<FilterId>("all");
  const [autoscroll, setAutoscroll] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => subscribeLogs(setEntries), []);

  useEffect(() => {
    if (autoscroll) {
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    }
  }, [entries, autoscroll]);

  const visible = filter === "all" ? entries : entries.filter((e) => e.level === filter);
  const counts = {
    all: entries.length,
    info: entries.filter((e) => e.level === "info").length,
    success: entries.filter((e) => e.level === "success").length,
    warn: entries.filter((e) => e.level === "warn").length,
    error: entries.filter((e) => e.level === "error").length,
  };

  const exportJson = async () => {
    const all = getLogs();
    const payload = {
      app: "AMADEUS",
      exportedAt: new Date().toISOString(),
      total: all.length,
      logs: all.map((e) => ({
        ts: e.ts,
        time: new Date(e.ts).toISOString(),
        level: e.level,
        provider: e.provider,
        model: e.model,
        status: e.status,
        durationMs: e.durationMs,
        message: e.message,
        explain: e.explain,
        detail: e.detail,
      })),
    };
    const json = JSON.stringify(payload, null, 2);
    const filename = `amadeus-logs-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;

    if (Platform.OS === "web") {
      try {
        const w = globalThis as unknown as { document?: Document; URL?: typeof URL };
        if (w.document && w.URL) {
          const blob = new Blob([json], { type: "application/json" });
          const url = w.URL.createObjectURL(blob);
          const a = w.document.createElement("a");
          a.href = url;
          a.download = filename;
          w.document.body.appendChild(a);
          a.click();
          w.document.body.removeChild(a);
          setTimeout(() => w.URL!.revokeObjectURL(url), 1000);
        }
      } catch (err: unknown) {
        Alert.alert("Export failed", err instanceof Error ? err.message : String(err));
      }
      return;
    }
    try {
      await Share.share({ message: json, title: filename });
    } catch (err: unknown) {
      Alert.alert("Export failed", err instanceof Error ? err.message : String(err));
    }
  };

  const exportTxt = async () => {
    const all = getLogs();
    const txt = all
      .map((e) => {
        const time = new Date(e.ts).toISOString();
        const head =
          `[${time}] ${e.level.toUpperCase()}` +
          (e.provider ? ` ${e.provider}` : "") +
          (e.model ? ` (${e.model})` : "") +
          (e.status ? ` ${e.status}` : "") +
          (e.durationMs != null ? ` ${e.durationMs}ms` : "") +
          ` :: ${e.message}`;
        const exp = e.explain ? `\n  ↳ ${e.explain}` : "";
        const det = e.detail ? `\n  detail: ${e.detail}` : "";
        return head + exp + det;
      })
      .join("\n");
    const filename = `amadeus-logs-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;

    if (Platform.OS === "web") {
      try {
        const w = globalThis as unknown as { document?: Document; URL?: typeof URL };
        if (w.document && w.URL) {
          const blob = new Blob([txt], { type: "text/plain" });
          const url = w.URL.createObjectURL(blob);
          const a = w.document.createElement("a");
          a.href = url;
          a.download = filename;
          w.document.body.appendChild(a);
          a.click();
          w.document.body.removeChild(a);
          setTimeout(() => w.URL!.revokeObjectURL(url), 1000);
        }
      } catch (err: unknown) {
        Alert.alert("Export failed", err instanceof Error ? err.message : String(err));
      }
      return;
    }
    try {
      await Share.share({ message: txt, title: filename });
    } catch (err: unknown) {
      Alert.alert("Export failed", err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: "Logs" }} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ padding: 12 }}>
          <SectionHeader
            title="Live Log Terminal"
            subtitle="Every AI request, response, and error — with explanations."
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
            {(["all", "info", "success", "warn", "error"] as FilterId[]).map((f) => {
              const active = filter === f;
              const c = f === "all" ? colors.foreground : LEVEL_COLOR[f as LogLevel];
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active ? c : colors.border,
                    backgroundColor: active ? c + "22" : "transparent",
                  }}
                >
                  <Text style={{ color: active ? c : colors.mutedForeground, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
                    {f.toUpperCase()} {counts[f]}
                  </Text>
                </Pressable>
              );
            })}
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={() => setAutoscroll((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: autoscroll ? colors.primary : colors.border,
              }}
            >
              <Text style={{ color: autoscroll ? colors.primary : colors.mutedForeground, fontSize: 11 }}>
                {autoscroll ? "AUTO" : "PAUSED"}
              </Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
            <ToolBtn icon="download" label="JSON" onPress={exportJson} colors={colors} disabled={entries.length === 0} />
            <ToolBtn icon="file-text" label="TXT" onPress={exportTxt} colors={colors} disabled={entries.length === 0} />
            <View style={{ flex: 1 }} />
            <ToolBtn
              icon="trash-2"
              label="Clear"
              onPress={() =>
                Alert.alert("Clear all logs?", "Removes the local log buffer.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Clear", style: "destructive", onPress: clearLogs },
                ])
              }
              colors={colors}
              destructive
              disabled={entries.length === 0}
            />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1, backgroundColor: "#020203" }}
          contentContainerStyle={{ padding: 10, paddingBottom: 40 }}
          onScrollBeginDrag={() => setAutoscroll(false)}
        >
          {visible.length === 0 ? (
            <Empty title="No log entries" hint="Send a message and they'll stream here." icon="terminal" />
          ) : (
            visible.map((e) => {
              const open = !!expanded[e.id];
              const c = LEVEL_COLOR[e.level];
              const time = new Date(e.ts).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              });
              const head =
                `[${time}] ` +
                (e.provider ? `${e.provider.toUpperCase()} ` : "") +
                (e.model ? `· ${e.model} ` : "") +
                (e.status ? `· ${e.status} ` : "") +
                (e.durationMs != null ? `· ${e.durationMs}ms ` : "") +
                "→ " +
                e.message;
              return (
                <Pressable key={e.id} onPress={() => setExpanded((p) => ({ ...p, [e.id]: !open }))}>
                  <View style={[styles.row, { borderLeftColor: c }]}>
                    <Feather name={LEVEL_GLYPH[e.level]} size={11} color={c} style={{ marginTop: 3 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.line, { color: "#e5e7eb" }]}>{head}</Text>
                      {e.explain ? (
                        <Text style={[styles.explain, { color: c }]}>{open ? e.explain : truncate(e.explain, 120)}</Text>
                      ) : null}
                      {open && e.detail ? (
                        <View style={[styles.detail, { backgroundColor: "#0a0a0c", borderColor: "#1f1f22" }]}>
                          <Text style={[styles.line, { color: "#9ca3af", fontSize: 11 }]}>{e.detail}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </View>
    </>
  );
}

function ToolBtn({
  icon,
  label,
  onPress,
  disabled,
  destructive,
  colors,
}: {
  icon: keyof typeof import("@expo/vector-icons").Feather.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
  colors: ReturnType<typeof useColors>;
}) {
  const c = destructive ? colors.destructive : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: disabled ? colors.border : c,
        opacity: disabled ? 0.4 : 1,
        backgroundColor: c + "11",
      }}
    >
      <Feather name={icon} size={12} color={c} />
      <Text style={{ color: c, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>{label}</Text>
    </Pressable>
  );
}

function truncate(s: string, n: number) {
  return s.length <= n ? s : s.slice(0, n - 1) + "…";
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderLeftWidth: 2,
    marginBottom: 4,
  },
  line: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: "Inter_500Medium",
  },
  explain: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
    fontFamily: "Inter_400Regular",
  },
  detail: {
    marginTop: 6,
    padding: 8,
    borderWidth: 1,
    borderRadius: 6,
  },
});
