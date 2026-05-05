import type { WorldlineLabel, WorldlineState } from "./types";

export const STEINS_GATE_DIVERGENCE = 1.048596;

export const WORLDLINE_OPTIONS: { label: WorldlineLabel; value: number; desc: string; color: string }[] = [
  { label: "α", value: 0.337187, desc: "Alpha worldline. SERN maintains control. The darkest path.", color: "#f59e0b" },
  { label: "β", value: 0.571024, desc: "Beta worldline. Kurisu lives, Mayuri is gone. The cruel tradeoff.", color: "#dc2626" },
  { label: "γ", value: 0.456903, desc: "Gamma worldline. Instability. Time machines proliferate.", color: "#14b8a6" },
  { label: "δ", value: 0.275349, desc: "Delta worldline. Ruka's wish reshapes everything.", color: "#8b5cf6" },
  { label: "ε", value: 0.159513, desc: "Epsilon worldline. Unknown. Data is sparse.", color: "#6b7280" },
  { label: "Steins;Gate", value: 1.048596, desc: "1.048596% — The worldline where everything works out. Earn it.", color: "#fbbf24" },
];

export function labelFromDivergence(div: number): WorldlineLabel {
  if (div >= 1.0) return "Steins;Gate";
  if (div >= 0.55) return "β";
  if (div >= 0.44) return "γ";
  if (div >= 0.32) return "α";
  if (div >= 0.25) return "δ";
  return "ε";
}

export function colorForWorldline(label: WorldlineLabel): string {
  return WORLDLINE_OPTIONS.find((w) => w.label === label)?.color ?? "#6b7280";
}

export function formatDivergence(div: number): string {
  return div.toFixed(6) + "%";
}

export const DIVERGENCE_SHIFTS: Record<string, number> = {
  task_C: 0.001,
  task_B: 0.003,
  task_A: 0.007,
  task_S: 0.010,
  quest_S: 0.020,
  mission_SS: 0.050,
  mission_SSS: 0.100,
  sern_beat: 0.200,
  task_failed: -0.005,
};

export function rankFromDifficulty(difficulty: string): "C" | "B" | "A" | "S" | "SS" | "SSS" {
  switch (difficulty) {
    case "trivial": return "C";
    case "easy": return "B";
    case "medium": return "A";
    case "hard": return "S";
    case "epic": return "SS";
    default: return "C";
  }
}

export function divergenceShiftForRank(rank: string): number {
  return DIVERGENCE_SHIFTS[`task_${rank}`] ?? DIVERGENCE_SHIFTS.task_C;
}

export const DIVERGENCE_MILESTONES = [
  { value: 0.5, message: "Halfway. The worldline acknowledges your progress." },
  { value: 0.7, message: "Significant. Few reach this without faltering." },
  { value: 0.9, message: "You're close. Don't waste this reading, Okabe." },
  { value: 1.0, message: "One percent. The Steins;Gate worldline is visible from here." },
  { value: 1.048596, message: "1.048596%. You've reached it. The Steins;Gate worldline is real, Desh. El Psy Kongroo." },
];

export function checkMilestone(prev: number, next: number): string | null {
  for (const m of DIVERGENCE_MILESTONES) {
    if (prev < m.value && next >= m.value) return m.message;
  }
  return null;
}

export function defaultWorldline(): WorldlineState {
  return {
    divergence: 0.337187,
    label: "α",
    wish: "",
    onboarded: false,
  };
}
