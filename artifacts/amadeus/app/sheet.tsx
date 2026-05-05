import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useColors } from "@/hooks/useColors";

const KEY = "amadeus.sheet.v2";

interface SheetData {
  rows: number;
  cols: number;
  cells: Record<string, string>;
  bold: Record<string, boolean>;
}

const DEFAULT: SheetData = { rows: 24, cols: 10, cells: {}, bold: {} };

function colName(c: number) {
  let s = "";
  let n = c;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

function colIdx(name: string): number {
  let n = 0;
  for (let i = 0; i < name.length; i++) {
    n = n * 26 + (name.charCodeAt(i) - 64);
  }
  return n - 1;
}

function rangeValues(a: string, b: string, cells: Record<string, string>, depth: number, evalFn: (s: string, d: number) => string): number[] {
  const ma = a.match(/^([A-Z]+)(\d+)$/);
  const mb = b.match(/^([A-Z]+)(\d+)$/);
  if (!ma || !mb) return [];
  const c1 = colIdx(ma[1]);
  const r1 = parseInt(ma[2], 10) - 1;
  const c2 = colIdx(mb[1]);
  const r2 = parseInt(mb[2], 10) - 1;
  const out: number[] = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      const v = parseFloat(evalFn(cells[`${r}_${c}`] || "", depth + 1));
      if (!isNaN(v)) out.push(v);
    }
  }
  return out;
}

function evalCell(raw: string, cells: Record<string, string>, depth = 0): string {
  if (!raw || depth > 8) return raw || "";
  if (!raw.startsWith("=")) return raw;
  let expr = raw.slice(1).toUpperCase();

  const fns: { name: string; calc: (vals: number[]) => number }[] = [
    { name: "SUM", calc: (v) => v.reduce((a, b) => a + b, 0) },
    { name: "AVG", calc: (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0) },
    { name: "AVERAGE", calc: (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0) },
    { name: "MIN", calc: (v) => (v.length ? Math.min(...v) : 0) },
    { name: "MAX", calc: (v) => (v.length ? Math.max(...v) : 0) },
    { name: "COUNT", calc: (v) => v.length },
  ];
  for (const fn of fns) {
    const re = new RegExp(`${fn.name}\\(([A-Z]+\\d+):([A-Z]+\\d+)\\)`, "g");
    expr = expr.replace(re, (_, a: string, b: string) => {
      const vals = rangeValues(a, b, cells, depth, (s, d) => evalCell(s, cells, d));
      return String(fn.calc(vals));
    });
  }

  // ABS(x), ROUND(x), SQRT(x)
  expr = expr.replace(/ABS\(([^()]+)\)/g, (_, inner: string) => {
    const v = parseFloat(evalExpr(inner, cells, depth));
    return String(Math.abs(isNaN(v) ? 0 : v));
  });
  expr = expr.replace(/ROUND\(([^()]+)\)/g, (_, inner: string) => {
    const v = parseFloat(evalExpr(inner, cells, depth));
    return String(Math.round(isNaN(v) ? 0 : v));
  });
  expr = expr.replace(/SQRT\(([^()]+)\)/g, (_, inner: string) => {
    const v = parseFloat(evalExpr(inner, cells, depth));
    return String(Math.sqrt(Math.max(0, isNaN(v) ? 0 : v)));
  });

  // IF(cond, a, b) — only simple cond `X<Y`, `X>Y`, `X=Y`, `X<=Y`, `X>=Y`
  expr = expr.replace(/IF\(([^,()]+),([^,()]+),([^()]+)\)/g, (_, cond: string, a: string, b: string) => {
    const m = cond.match(/(.+?)(<=|>=|<>|<|>|=)(.+)/);
    if (!m) return "0";
    const lv = parseFloat(evalExpr(m[1], cells, depth));
    const rv = parseFloat(evalExpr(m[3], cells, depth));
    const op = m[2];
    let truth = false;
    if (op === "<") truth = lv < rv;
    else if (op === ">") truth = lv > rv;
    else if (op === "=") truth = lv === rv;
    else if (op === "<=") truth = lv <= rv;
    else if (op === ">=") truth = lv >= rv;
    else if (op === "<>") truth = lv !== rv;
    return truth ? evalExpr(a, cells, depth) : evalExpr(b, cells, depth);
  });

  return evalExpr(expr, cells, depth);
}

function evalExpr(expr: string, cells: Record<string, string>, depth: number): string {
  let e = expr.trim();
  e = e.replace(/[A-Z]+\d+/g, (m) => {
    const mm = m.match(/^([A-Z]+)(\d+)$/);
    if (!mm) return "0";
    const c = colIdx(mm[1]);
    const r = parseInt(mm[2], 10) - 1;
    const v = evalCell(cells[`${r}_${c}`] || "0", cells, depth + 1);
    const n = parseFloat(v);
    return isNaN(n) ? "0" : String(n);
  });
  if (!/^[\d+\-*/().\s]+$/.test(e)) return "#ERR";
  try {
    // eslint-disable-next-line no-new-func
    const v = Function(`"use strict"; return (${e})`)();
    return String(v);
  } catch {
    return "#ERR";
  }
}

export default function SheetScreen() {
  const colors = useColors();
  const [data, setData] = useState<SheetData>(DEFAULT);
  const [active, setActive] = useState<{ r: number; c: number } | null>(null);
  const [editor, setEditor] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v) {
        try {
          const parsed = JSON.parse(v);
          setData({ ...DEFAULT, ...parsed });
        } catch { /* ignore */ }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(data));
  }, [data]);

  const computed = useMemo(() => {
    const out: Record<string, string> = {};
    for (const k of Object.keys(data.cells)) {
      out[k] = evalCell(data.cells[k], data.cells);
    }
    return out;
  }, [data.cells]);

  const commit = () => {
    if (!active) return;
    setData((p) => ({ ...p, cells: { ...p.cells, [`${active.r}_${active.c}`]: editor } }));
  };

  const select = (r: number, c: number) => {
    if (active) commit();
    setActive({ r, c });
    setEditor(data.cells[`${r}_${c}`] || "");
  };

  const toggleBold = () => {
    if (!active) return;
    const k = `${active.r}_${active.c}`;
    setData((p) => ({ ...p, bold: { ...p.bold, [k]: !p.bold[k] } }));
  };

  const addRow = () => setData((p) => ({ ...p, rows: p.rows + 4 }));
  const addCol = () => setData((p) => ({ ...p, cols: p.cols + 2 }));
  const clearActive = () => {
    if (!active) return;
    const k = `${active.r}_${active.c}`;
    setData((p) => {
      const cells = { ...p.cells };
      delete cells[k];
      return { ...p, cells };
    });
    setEditor("");
  };
  const clearSheet = () => {
    setData({ ...DEFAULT });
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
          <Pressable onPress={toggleBold} style={{ padding: 8 }} disabled={!active}>
            <Feather name="bold" size={16} color={active ? colors.foreground : colors.mutedForeground} />
          </Pressable>
          <Pressable onPress={clearActive} style={{ padding: 8 }} disabled={!active}>
            <Feather name="x" size={16} color={active ? colors.foreground : colors.mutedForeground} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View>
              <View style={{ flexDirection: "row" }}>
                <View style={[styles.headerCell, { width: 36, backgroundColor: colors.muted }]} />
                {Array.from({ length: data.cols }).map((_, c) => (
                  <View key={c} style={[styles.headerCell, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
                      {colName(c)}
                    </Text>
                  </View>
                ))}
              </View>
              {Array.from({ length: data.rows }).map((_, r) => (
                <View key={r} style={{ flexDirection: "row" }}>
                  <View style={[styles.headerCell, { width: 36, backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{r + 1}</Text>
                  </View>
                  {Array.from({ length: data.cols }).map((_, c) => {
                    const k = `${r}_${c}`;
                    const isActive = active?.r === r && active?.c === c;
                    const v = computed[k] || "";
                    const bold = data.bold[k];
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
                            fontFamily: bold ? "Inter_700Bold" : "Inter_400Regular",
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

        <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
          <Pressable onPress={addRow} style={styles.fbtn}>
            <Feather name="plus" size={12} color={colors.foreground} />
            <Text style={{ color: colors.foreground, fontSize: 11 }}>Rows</Text>
          </Pressable>
          <Pressable onPress={addCol} style={styles.fbtn}>
            <Feather name="plus" size={12} color={colors.foreground} />
            <Text style={{ color: colors.foreground, fontSize: 11 }}>Cols</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Text style={{ color: colors.mutedForeground, fontSize: 9 }}>
            =SUM =AVG =MIN =MAX =COUNT =IF =ABS =ROUND =SQRT
          </Text>
          <Pressable onPress={clearSheet} style={{ padding: 6 }}>
            <Feather name="trash-2" size={14} color={colors.destructive} />
          </Pressable>
        </View>
      </View>
    </>
  );
}

const CELL_W = 92;
const CELL_H = 34;

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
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
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    borderTopWidth: 1,
  },
  fbtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
