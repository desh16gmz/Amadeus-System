import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useColors } from "@/hooks/useColors";

const ROWS = 20;
const COLS = 8;
const KEY = "amadeus.sheet.v1";

type Cells = Record<string, string>;

function colName(c: number) {
  return String.fromCharCode(65 + c);
}

function evalCell(raw: string, cells: Cells, depth = 0): string {
  if (!raw || depth > 6) return raw || "";
  if (!raw.startsWith("=")) return raw;
  let expr = raw.slice(1).toUpperCase();

  // Handle SUM(A1:A5)
  expr = expr.replace(/SUM\(([A-Z]\d+):([A-Z]\d+)\)/g, (_, a: string, b: string) => {
    const c1 = a.charCodeAt(0) - 65;
    const r1 = parseInt(a.slice(1), 10) - 1;
    const c2 = b.charCodeAt(0) - 65;
    const r2 = parseInt(b.slice(1), 10) - 1;
    let sum = 0;
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
      for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
        const v = parseFloat(evalCell(cells[`${r}_${c}`] || "", cells, depth + 1));
        if (!isNaN(v)) sum += v;
      }
    }
    return String(sum);
  });
  // Handle AVG(A1:A5)
  expr = expr.replace(/AVG\(([A-Z]\d+):([A-Z]\d+)\)/g, (_, a: string, b: string) => {
    const c1 = a.charCodeAt(0) - 65;
    const r1 = parseInt(a.slice(1), 10) - 1;
    const c2 = b.charCodeAt(0) - 65;
    const r2 = parseInt(b.slice(1), 10) - 1;
    let sum = 0;
    let n = 0;
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
      for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
        const v = parseFloat(evalCell(cells[`${r}_${c}`] || "", cells, depth + 1));
        if (!isNaN(v)) { sum += v; n += 1; }
      }
    }
    return n > 0 ? String(sum / n) : "0";
  });

  // Resolve cell refs
  expr = expr.replace(/[A-Z]\d+/g, (m) => {
    const c = m.charCodeAt(0) - 65;
    const r = parseInt(m.slice(1), 10) - 1;
    const v = evalCell(cells[`${r}_${c}`] || "0", cells, depth + 1);
    const n = parseFloat(v);
    return isNaN(n) ? "0" : String(n);
  });

  // Safe arithmetic only
  if (!/^[\d+\-*/().\s]+$/.test(expr)) return "#ERR";
  try {
    // eslint-disable-next-line no-new-func
    const v = Function(`"use strict"; return (${expr})`)();
    return String(v);
  } catch {
    return "#ERR";
  }
}

export default function SheetScreen() {
  const colors = useColors();
  const [cells, setCells] = useState<Cells>({});
  const [active, setActive] = useState<{ r: number; c: number } | null>(null);
  const [editor, setEditor] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v) {
        try { setCells(JSON.parse(v)); } catch { /* ignore */ }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(cells));
  }, [cells]);

  const computed = useMemo(() => {
    const out: Cells = {};
    for (const k of Object.keys(cells)) {
      out[k] = evalCell(cells[k], cells);
    }
    return out;
  }, [cells]);

  const commit = () => {
    if (!active) return;
    setCells((p) => ({ ...p, [`${active.r}_${active.c}`]: editor }));
  };

  const select = (r: number, c: number) => {
    if (active) commit();
    setActive({ r, c });
    setEditor(cells[`${r}_${c}`] || "");
  };

  const clearSheet = () => {
    setCells({});
    setActive(null);
    setEditor("");
  };

  return (
    <>
      <Stack.Screen options={{ title: "Spreadsheet" }} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.toolbar, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, width: 50 }}>
            {active ? `${colName(active.c)}${active.r + 1}` : "—"}
          </Text>
          <TextInput
            value={editor}
            onChangeText={setEditor}
            onBlur={commit}
            onSubmitEditing={commit}
            placeholder="value or =SUM(A1:A5)"
            placeholderTextColor={colors.mutedForeground}
            style={{
              flex: 1,
              color: colors.foreground,
              backgroundColor: colors.input,
              borderRadius: 8,
              paddingHorizontal: 10,
              paddingVertical: 6,
              fontSize: 13,
              fontFamily: "Inter_500Medium",
            }}
          />
          <Pressable onPress={clearSheet} style={{ padding: 8 }}>
            <Feather name="trash-2" size={16} color={colors.destructive} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View>
              <View style={{ flexDirection: "row" }}>
                <View style={[styles.headerCell, { width: 36, backgroundColor: colors.muted }]} />
                {Array.from({ length: COLS }).map((_, c) => (
                  <View key={c} style={[styles.headerCell, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
                      {colName(c)}
                    </Text>
                  </View>
                ))}
              </View>
              {Array.from({ length: ROWS }).map((_, r) => (
                <View key={r} style={{ flexDirection: "row" }}>
                  <View style={[styles.headerCell, { width: 36, backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{r + 1}</Text>
                  </View>
                  {Array.from({ length: COLS }).map((_, c) => {
                    const isActive = active?.r === r && active?.c === c;
                    const v = computed[`${r}_${c}`] || "";
                    return (
                      <Pressable
                        key={c}
                        onPress={() => select(r, c)}
                        style={[
                          styles.cell,
                          {
                            borderColor: colors.border,
                            backgroundColor: isActive ? colors.accent : colors.card,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: isActive ? colors.accentForeground : colors.foreground,
                            fontSize: 12,
                            fontFamily: "Inter_400Regular",
                          }}
                          numberOfLines={1}
                        >
                          {v}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </ScrollView>

        <View style={[styles.help, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
            Formulas: =A1+B1, =SUM(A1:A5), =AVG(B1:B10). Tap any cell to edit.
          </Text>
        </View>
      </View>
    </>
  );
}

const CELL_W = 88;
const CELL_H = 34;

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  headerCell: {
    width: CELL_W,
    height: CELL_H,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    width: CELL_W,
    height: CELL_H,
    paddingHorizontal: 6,
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  help: {
    padding: 8,
    borderTopWidth: 1,
  },
});
