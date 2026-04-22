export interface EconomyState {
  tokens: number;
  xp: number;
  level: number;
  streak: number;
  penaltyMultiplier: number; // compounds intra-day, resets at midnight
  lastReset: string; // YYYY-MM-DD
  history: EconomyEvent[];
}

export interface EconomyEvent {
  id: string;
  ts: number;
  delta: number;
  reason: string;
  kind: "reward" | "penalty" | "spend" | "system";
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function rolloverIfNeeded(s: EconomyState): EconomyState {
  const t = todayKey();
  if (s.lastReset === t) return s;
  return { ...s, penaltyMultiplier: 1, lastReset: t };
}

export function levelFromXP(xp: number): number {
  // 100, 250, 450, 700, 1000, ...
  let level = 1;
  let need = 100;
  let acc = 0;
  while (xp >= acc + need) {
    acc += need;
    level += 1;
    need += 50 * level;
  }
  return level;
}
