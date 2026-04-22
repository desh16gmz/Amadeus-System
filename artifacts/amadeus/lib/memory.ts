// Lightweight semantic-ish memory: token-frequency vectors + cosine similarity.
// Plus a simple graph store for relations (task -> habit -> goal -> emotion).

export interface MemoryNode {
  id: string;
  kind: "conversation" | "task" | "habit" | "goal" | "emotion" | "finance" | "note";
  text: string;
  ts: number;
  refs?: string[]; // graph edges to other node ids
  meta?: Record<string, unknown>;
}

const STOP = new Set([
  "the", "a", "an", "and", "or", "but", "if", "then", "of", "to", "in", "on", "for",
  "is", "are", "was", "were", "be", "been", "being", "this", "that", "it", "its",
  "i", "you", "he", "she", "we", "they", "as", "at", "by", "from", "with", "do",
  "did", "does", "have", "has", "had", "not", "no", "yes",
]);

function tokens(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9]{2,}/g) || []).filter((t) => !STOP.has(t));
}

function vec(s: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of tokens(s)) m.set(t, (m.get(t) || 0) + 1);
  return m;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const v of a.values()) na += v * v;
  for (const v of b.values()) nb += v * v;
  for (const [k, v] of a) {
    const bv = b.get(k);
    if (bv) dot += v * bv;
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function recall(nodes: MemoryNode[], query: string, k = 5): MemoryNode[] {
  if (!query.trim()) return [];
  const qv = vec(query);
  const scored = nodes.map((n) => ({ n, s: cosine(qv, vec(n.text)) }));
  scored.sort((x, y) => y.s - x.s);
  return scored.filter((x) => x.s > 0).slice(0, k).map((x) => x.n);
}

export function summarizeRecall(memo: MemoryNode[]): string {
  if (memo.length === 0) return "";
  return (
    "Relevant memory fragments:\n" +
    memo
      .map(
        (m) =>
          `- [${m.kind} @ ${new Date(m.ts).toLocaleString()}] ${m.text.slice(0, 240)}`
      )
      .join("\n")
  );
}
