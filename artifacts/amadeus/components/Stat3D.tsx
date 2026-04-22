import React, { useEffect, useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

interface Series {
  label: string;
  values: number[];
  color: string;
}

interface Props {
  series: Series[];
  size?: number;
  spinning?: boolean;
}

export function Stat3D({ series, size = 280, spinning = true }: Props) {
  const colors = useColors();
  const [angle, setAngle] = useState(0);
  const [tilt, setTilt] = useState(0.35);
  const [interactive, setInteractive] = useState(false);
  const angleRef = useRef(0);
  const tiltRef = useRef(0.35);
  const startRef = useRef({ angle: 0, tilt: 0.35 });

  useEffect(() => { angleRef.current = angle; }, [angle]);
  useEffect(() => { tiltRef.current = tilt; }, [tilt]);

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 1 || Math.abs(g.dy) > 1,
      onPanResponderGrant: () => {
        setInteractive(true);
        startRef.current = { angle: angleRef.current, tilt: tiltRef.current };
      },
      onPanResponderMove: (_e, g) => {
        setAngle((startRef.current.angle + g.dx * 0.7) % 360);
        const newTilt = Math.max(-0.6, Math.min(0.9, startRef.current.tilt + g.dy * 0.004));
        setTilt(newTilt);
      },
    })
  ).current;

  const raf = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!spinning || interactive) return;
    raf.current = setInterval(() => setAngle((a) => (a + 0.6) % 360), 50);
    return () => {
      if (raf.current) clearInterval(raf.current);
    };
  }, [spinning, interactive]);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.36;
  const axes = Math.max(3, series[0]?.values.length || 7);

  function project(x: number, y: number, z: number) {
    const rad = (angle * Math.PI) / 180;
    const xr = x * Math.cos(rad) - z * Math.sin(rad);
    const zr = x * Math.sin(rad) + z * Math.cos(rad);
    const yt = y * 0.85 + zr * tilt;
    return { x: cx + xr, y: cy + yt };
  }

  const axisLines = [];
  for (let i = 0; i < axes; i++) {
    const a = (i / axes) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const top = project(x, -radius * 0.3, z);
    const bot = project(x, radius * 0.3, z);
    axisLines.push(
      <Line key={`ax${i}`} x1={bot.x} y1={bot.y} x2={top.x} y2={top.y} stroke={colors.border} strokeWidth={1} />
    );
  }

  const ringPts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const p = project(Math.cos(a) * radius, radius * 0.3, Math.sin(a) * radius);
    ringPts.push(`${p.x},${p.y}`);
  }
  const topPts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const p = project(Math.cos(a) * radius, -radius * 0.3, Math.sin(a) * radius);
    topPts.push(`${p.x},${p.y}`);
  }

  return (
    <View {...responder.panHandlers}>
      <Svg width={size} height={size}>
        <G>
          <Polygon points={ringPts.join(" ")} fill="none" stroke={colors.border} strokeWidth={1} />
          <Polygon points={topPts.join(" ")} fill="none" stroke={colors.border} strokeWidth={1} />
          {axisLines}
          {series.map((s, si) => {
            const pts: { x: number; y: number; v: number; label: string }[] = [];
            for (let i = 0; i < axes; i++) {
              const a = (i / axes) * Math.PI * 2;
              const v = (s.values[i] ?? 0) / 100;
              const r = radius * (0.2 + v * 0.8);
              const x = Math.cos(a) * r;
              const z = Math.sin(a) * r;
              const y = -radius * 0.3 + (1 - v) * radius * 0.6;
              const p = project(x, y, z);
              pts.push({ ...p, v: s.values[i] ?? 0, label: s.label });
            }
            const path = `M ${pts.map((p) => `${p.x},${p.y}`).join(" L ")} Z`;
            return (
              <G key={si}>
                <Path d={path} fill={s.color} fillOpacity={0.18} stroke={s.color} strokeWidth={1.6} />
                {pts.map((p, i) => (
                  <Circle key={i} cx={p.x} cy={p.y} r={3} fill={s.color} />
                ))}
              </G>
            );
          })}
          {series.map((s, si) => (
            <SvgText key={`l${si}`} x={16} y={20 + si * 16} fill={s.color} fontSize={11} fontWeight="600">
              {s.label}
            </SvgText>
          ))}
          <SvgText x={size - 16} y={size - 10} fill={colors.mutedForeground} fontSize={9} textAnchor="end">
            drag to rotate · {interactive ? "manual" : "auto"}
          </SvgText>
        </G>
      </Svg>
    </View>
  );
}
