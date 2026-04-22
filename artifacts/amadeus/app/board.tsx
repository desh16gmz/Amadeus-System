import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Ellipse, Line, Path, Rect } from "react-native-svg";

import { useColors } from "@/hooks/useColors";
import { uid } from "@/lib/storage";

type Tool = "pen" | "eraser" | "line" | "rect" | "ellipse";

interface ShapeBase {
  id: string;
  color: string;
  width: number;
}

interface PathShape extends ShapeBase {
  kind: "path";
  d: string;
}
interface RectShape extends ShapeBase {
  kind: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
}
interface EllipseShape extends ShapeBase {
  kind: "ellipse";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}
interface LineShape extends ShapeBase {
  kind: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

type Shape = PathShape | RectShape | EllipseShape | LineShape;

const KEY = "amadeus.board.v2";
const COLORS = ["#f5f5f7", "#e63946", "#fbbf24", "#4ade80", "#60a5fa", "#a855f7"];
const WIDTHS = [2, 4, 8];

interface Drag {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export default function BoardScreen() {
  const colors = useColors();
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(WIDTHS[1]);
  const drawing = useRef<PathShape | null>(null);
  const drag = useRef<Drag | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v) {
        try { setShapes(JSON.parse(v)); } catch { /* ignore */ }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(shapes));
  }, [shapes]);

  const eraseAt = (x: number, y: number) => {
    setShapes((p) =>
      p.filter((s) => {
        if (s.kind === "rect") return !(x >= s.x - 8 && x <= s.x + s.w + 8 && y >= s.y - 8 && y <= s.y + s.h + 8);
        if (s.kind === "ellipse") {
          const dx = (x - s.cx) / Math.max(1, s.rx);
          const dy = (y - s.cy) / Math.max(1, s.ry);
          return dx * dx + dy * dy > 1.2;
        }
        if (s.kind === "line") {
          const A = { x: s.x1, y: s.y1 };
          const B = { x: s.x2, y: s.y2 };
          const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
          const t = Math.max(0, Math.min(1, ((x - A.x) * (B.x - A.x) + (y - A.y) * (B.y - A.y)) / (len * len)));
          const px = A.x + t * (B.x - A.x);
          const py = A.y + t * (B.y - A.y);
          return Math.hypot(px - x, py - y) > 12;
        }
        // path approximate: skip if contains coordinates near point
        const coords = s.d.match(/-?\d+(\.\d+)?/g)?.map(Number) || [];
        for (let i = 0; i < coords.length - 1; i += 2) {
          if (Math.hypot(coords[i] - x, coords[i + 1] - y) < 14) return false;
        }
        return true;
      })
    );
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        if (tool === "pen") {
          drawing.current = { id: uid(), kind: "path", d: `M ${locationX} ${locationY}`, color, width };
        } else if (tool === "eraser") {
          eraseAt(locationX, locationY);
        } else {
          drag.current = { x0: locationX, y0: locationY, x1: locationX, y1: locationY };
        }
        setTick((t) => t + 1);
      },
      onPanResponderMove: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        if (tool === "pen" && drawing.current) {
          drawing.current = { ...drawing.current, d: `${drawing.current.d} L ${locationX} ${locationY}` };
        } else if (tool === "eraser") {
          eraseAt(locationX, locationY);
        } else if (drag.current) {
          drag.current = { ...drag.current, x1: locationX, y1: locationY };
        }
        setTick((t) => t + 1);
      },
      onPanResponderRelease: () => {
        if (tool === "pen" && drawing.current) {
          const f = drawing.current;
          setShapes((p) => [...p, f]);
          drawing.current = null;
        } else if (drag.current) {
          const { x0, y0, x1, y1 } = drag.current;
          if (tool === "rect") {
            setShapes((p) => [
              ...p,
              {
                id: uid(),
                kind: "rect",
                x: Math.min(x0, x1),
                y: Math.min(y0, y1),
                w: Math.abs(x1 - x0),
                h: Math.abs(y1 - y0),
                color,
                width,
              },
            ]);
          } else if (tool === "ellipse") {
            setShapes((p) => [
              ...p,
              {
                id: uid(),
                kind: "ellipse",
                cx: (x0 + x1) / 2,
                cy: (y0 + y1) / 2,
                rx: Math.abs(x1 - x0) / 2,
                ry: Math.abs(y1 - y0) / 2,
                color,
                width,
              },
            ]);
          } else if (tool === "line") {
            setShapes((p) => [...p, { id: uid(), kind: "line", x1: x0, y1: y0, x2: x1, y2: y1, color, width }]);
          }
          drag.current = null;
        }
        setTick((t) => t + 1);
      },
    })
  ).current;

  const undo = () => setShapes((p) => p.slice(0, -1));
  const clear = () => setShapes([]);

  const renderShape = (s: Shape, key: string) => {
    if (s.kind === "path")
      return <Path key={key} d={s.d} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    if (s.kind === "rect")
      return <Rect key={key} x={s.x} y={s.y} width={s.w} height={s.h} stroke={s.color} strokeWidth={s.width} fill="none" />;
    if (s.kind === "ellipse")
      return <Ellipse key={key} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} stroke={s.color} strokeWidth={s.width} fill="none" />;
    return <Line key={key} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.color} strokeWidth={s.width} strokeLinecap="round" />;
  };

  const liveShape = (() => {
    if (tool === "pen" && drawing.current) return renderShape(drawing.current, `live-${tick}`);
    if (drag.current) {
      const { x0, y0, x1, y1 } = drag.current;
      if (tool === "rect")
        return (
          <Rect
            key={`live-${tick}`}
            x={Math.min(x0, x1)}
            y={Math.min(y0, y1)}
            width={Math.abs(x1 - x0)}
            height={Math.abs(y1 - y0)}
            stroke={color}
            strokeWidth={width}
            fill="none"
            opacity={0.7}
          />
        );
      if (tool === "ellipse")
        return (
          <Ellipse
            key={`live-${tick}`}
            cx={(x0 + x1) / 2}
            cy={(y0 + y1) / 2}
            rx={Math.abs(x1 - x0) / 2}
            ry={Math.abs(y1 - y0) / 2}
            stroke={color}
            strokeWidth={width}
            fill="none"
            opacity={0.7}
          />
        );
      if (tool === "line")
        return (
          <Line key={`live-${tick}`} x1={x0} y1={y0} x2={x1} y2={y1} stroke={color} strokeWidth={width} opacity={0.7} />
        );
    }
    return null;
  })();

  const TOOLS: { id: Tool; icon: keyof typeof Feather.glyphMap }[] = [
    { id: "pen", icon: "edit-2" },
    { id: "line", icon: "minus" },
    { id: "rect", icon: "square" },
    { id: "ellipse", icon: "circle" },
    { id: "eraser", icon: "x-circle" },
  ];

  return (
    <>
      <Stack.Screen options={{ title: "Whiteboard" }} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.toolbar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {TOOLS.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTool(t.id)}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: tool === t.id ? colors.accent : "transparent",
              }}
            >
              <Feather name={t.icon} size={16} color={tool === t.id ? colors.accentForeground : colors.foreground} />
            </Pressable>
          ))}
          <View style={{ width: 1, height: 18, backgroundColor: colors.border, marginHorizontal: 4 }} />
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
            {shapes.map((s) => renderShape(s, s.id))}
            {liveShape}
          </Svg>
          {shapes.length === 0 && !drawing.current && !drag.current ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.mutedForeground }}>Pick a tool. Draw anywhere.</Text>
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
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
});
