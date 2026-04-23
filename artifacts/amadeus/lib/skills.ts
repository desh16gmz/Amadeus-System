import { uid } from "./storage";

export type SkillRank = "SSS" | "SS" | "S" | "A" | "B" | "C" | "D" | "E" | "F";

export const RANK_ORDER: SkillRank[] = ["F", "E", "D", "C", "B", "A", "S", "SS", "SSS"];

export const RANK_FRAGMENTS: Record<SkillRank, number> = {
  F: 1, E: 3, D: 6, C: 10, B: 16, A: 24, S: 36, SS: 52, SSS: 75,
};

export const RANK_COLOR: Record<SkillRank, string> = {
  F: "#6b7280",
  E: "#9ca3af",
  D: "#a3e635",
  C: "#34d399",
  B: "#22d3ee",
  A: "#60a5fa",
  S: "#a855f7",
  SS: "#f472b6",
  SSS: "#fbbf24",
};

// Cumulative fragments required to reach each rank tier from F start.
const RANK_THRESHOLD: Record<SkillRank, number> = {
  F: 0, E: 5, D: 15, C: 35, B: 70, A: 130, S: 220, SS: 360, SSS: 560,
};

// Per-level fragment cost inside the current rank.
const LEVEL_COST = 10;

export interface AiSkill {
  id: string;
  name: string;
  rank: SkillRank;
  level: number;
  fragments: number; // total accumulated, monotonically increasing
  history: { ts: number; rank: SkillRank; fragments: number; reason: string }[];
}

export interface SkillAssessment {
  skills: { name: string; rank: SkillRank; reason: string; existingId?: string | null }[];
  comment?: string;
}

export function rankFromFragments(frag: number): SkillRank {
  let cur: SkillRank = "F";
  for (const r of RANK_ORDER) {
    if (frag >= RANK_THRESHOLD[r]) cur = r;
  }
  return cur;
}

export function levelFromFragments(frag: number): number {
  return 1 + Math.floor(frag / LEVEL_COST);
}

export function progressToNextRank(frag: number): { current: SkillRank; next?: SkillRank; pct: number } {
  const cur = rankFromFragments(frag);
  const idx = RANK_ORDER.indexOf(cur);
  if (idx === RANK_ORDER.length - 1) return { current: cur, pct: 100 };
  const next = RANK_ORDER[idx + 1];
  const span = RANK_THRESHOLD[next] - RANK_THRESHOLD[cur];
  const into = frag - RANK_THRESHOLD[cur];
  return { current: cur, next, pct: Math.max(0, Math.min(100, (into / span) * 100)) };
}

export function applyAssessment(
  existing: AiSkill[],
  assessment: SkillAssessment,
  taskTitle: string
): { skills: AiSkill[]; awarded: { name: string; rank: SkillRank; fragments: number }[] } {
  const skills = [...existing];
  const awarded: { name: string; rank: SkillRank; fragments: number }[] = [];
  for (const a of (assessment.skills || []).slice(0, 3)) {
    const rank = (RANK_ORDER as string[]).includes(a.rank) ? (a.rank as SkillRank) : "F";
    const frag = RANK_FRAGMENTS[rank];
    let target = a.existingId
      ? skills.find((s) => s.id === a.existingId)
      : skills.find((s) => s.name.toLowerCase().trim() === a.name.toLowerCase().trim());
    if (!target) {
      target = {
        id: uid(),
        name: a.name.trim(),
        rank,
        level: 1,
        fragments: 0,
        history: [],
      };
      skills.push(target);
    }
    target.fragments += frag;
    target.rank = rankFromFragments(target.fragments);
    target.level = levelFromFragments(target.fragments);
    target.history = [
      ...target.history.slice(-19),
      { ts: Date.now(), rank, fragments: frag, reason: taskTitle },
    ];
    awarded.push({ name: target.name, rank, fragments: frag });
  }
  return { skills, awarded };
}

export function parseAssessmentJson(raw: string): SkillAssessment | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    if (!Array.isArray(j.skills)) return null;
    const skills = j.skills
      .filter((s: unknown) => typeof s === "object" && s !== null)
      .map((s: { name?: unknown; rank?: unknown; reason?: unknown; existingId?: unknown }) => ({
        name: String(s.name || "").slice(0, 40),
        rank: String(s.rank || "F").toUpperCase() as SkillRank,
        reason: String(s.reason || "").slice(0, 120),
        existingId: typeof s.existingId === "string" ? s.existingId : null,
      }))
      .filter((s: { name: string }) => s.name.length > 0);
    return { skills, comment: typeof j.comment === "string" ? j.comment : undefined };
  } catch {
    return null;
  }
}
