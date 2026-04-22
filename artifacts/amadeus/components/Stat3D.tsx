import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Svg, { G, Line, Path, Text as SvgText, Polygon } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

interface Series {
  label: string;
  values: number[]; // 0..100, length 7
  color: string;
}

interface Props {
  series: Series[];
  size?: number;
  spinning?: boolean;
}

// Pseudo-3D radar/bar isometric. We project (x, y, z) -> 2D with simple isometric.
export function Stat3D({ series, size = 280, spinning = true }: Props) {
  const colors = useColors();
  const [angle, setAngle] = useState(0);

  const raf = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!spinning) return;
    raf.current = setInterval(() => setAngle((a) => (a + 0.6) % 360), 50);
    return () => {
      if (raf.current) clearInterval(raf.current);
    };
  }, [spinning]);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.36;
  const axes = Math.max(3, series[0]?.values.length || 7);

  function project(x: number, y: number, z: number) {
    const rad = (angle * Math.PI) / 180;
    const xr = x * Math.cos(rad) - z * Math.sin(rad);
    const zr = x * Math.sin(rad) + z * Math.cos(rad);
    // tilt
    const yt = y * 0.85 + zr * 0.35;
    return { x: cx + xr, y: cy + yt };
  }

  // axis lines
  const axisLines = [];
  for (let i = 0; i < axes; i++) {
    const a = (i / axes) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const top = project(x, -radius * 0.3, z);
    const bot = project(x, radius * 0.3, z);
    axisLines.push(
      <Line
        key={`ax${i}`}
        x1={bot.x}
        y1={bot.y}
        x2={top.x}
        y2={top.y}
        stroke={colors.border}
        strokeWidth={1}
      />
    );
  }

  // floor ring
  const ringPts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const p = project(Math.cos(a) * radius, radius * 0.3, Math.sin(a) * radius);
    ringPts.push(`${p.x},${p.y}`);
  }
  // top ring
  const topPts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const p = project(Math.cos(a) * radius, -radius * 0.3, Math.sin(a) * radius);
    topPts.push(`${p.x},${p.y}`);
  }

  return (
    <View>
      <Svg width={size} height={size}>
        <G>
          <Polygon points={ringPts.join(" ")} fill="none" stroke={colors.border} strokeWidth={1} />
          <Polygon points={topPts.join(" ")} fill="none" stroke={colors.border} strokeWidth={1} />
          {axisLines}
          {series.map((s, si) => {
            const pts: string[] = [];
            for (let i = 0; i < axes; i++) {
              const a = (i / axes) * Math.PI * 2;
              const v = (s.values[i] ?? 0) / 100;
              const r = radius * (0.2 + v * 0.8);
              const x = Math.cos(a) * r;
              const z = Math.sin(a) * r;
              const y = -radius * 0.3 + (1 - v) * radius * 0.6;
              const p = project(x, y, z);
              pts.push(`${p.x},${p.y}`);
            }
            pts.push(pts[0]);
            return (
              <Path
                key={si}
                d={`M ${pts.join(" L ")} Z`}
                fill={s.color}
                fillOpacity={0.18}
                stroke={s.color}
                strokeWidth={1.6}
              />
            );
          })}
          {series.map((s, si) => (
            <SvgText
              key={`l${si}`}
              x={16}
              y={20 + si * 16}
              fill={s.color}
              fontSize={11}
              fontWeight="600"
            >
              {s.label}
            </SvgText>
          ))}
        </G>
      </Svg>
    </View>
  );
}
