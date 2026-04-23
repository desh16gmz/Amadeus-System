// Agent action protocol — Kurisu emits ```action {json}``` blocks; we parse, strip
// them from displayed text, and either auto-execute or stage them for confirmation.

export type ActionChannel = "sms" | "whatsapp" | "email" | "share";
export type ActionDifficulty = "trivial" | "easy" | "medium" | "hard" | "epic";

export interface CreateTaskAction {
  type: "create_task";
  title: string;
  notes?: string;
  difficulty?: ActionDifficulty;
  dueAt?: string; // ISO
  reward?: number;
}
export interface CreateQuestAction {
  type: "create_quest";
  title: string;
  description?: string;
  steps: string[];
  reward?: number;
}
export interface CreateHabitAction {
  type: "create_habit";
  title: string;
  start: string; // HH:mm
  end: string;   // HH:mm
  weekdays?: number[];
  reward?: number;
  color?: string;
}
export interface CreateExpenseAction {
  type: "create_expense" | "create_income";
  amount: number;
  currency?: string;
  source?: string;
  category?: string;
  note?: string;
}
export interface SendMessageAction {
  type: "send_message";
  channel?: ActionChannel;
  recipient?: string;
  contact?: string;
  subject?: string;
  body: string;
}
export interface OpenUrlAction {
  type: "open_url";
  url: string;
}

export type AgentAction =
  | CreateTaskAction
  | CreateQuestAction
  | CreateHabitAction
  | CreateExpenseAction
  | SendMessageAction
  | OpenUrlAction;

export interface ParsedAction {
  id: string;
  action: AgentAction;
  status: "pending" | "executed" | "cancelled" | "failed";
  result?: string;
}

const ACTION_RE = /```action\s*\n([\s\S]*?)```/g;

let actionUid = 0;
function aid() {
  actionUid += 1;
  return `act_${Date.now().toString(36)}_${actionUid}`;
}

export function parseActions(raw: string): { cleaned: string; actions: ParsedAction[] } {
  if (!raw || !raw.includes("```action")) return { cleaned: raw, actions: [] };
  const actions: ParsedAction[] = [];
  const cleaned = raw
    .replace(ACTION_RE, (_, body: string) => {
      const trimmed = body.trim();
      try {
        const parsed = JSON.parse(trimmed) as AgentAction;
        if (parsed && typeof parsed === "object" && typeof (parsed as AgentAction).type === "string") {
          actions.push({ id: aid(), action: parsed, status: "pending" });
        }
      } catch {
        // try to recover: maybe Kurisu wrote multiple JSON objects
        const lines = trimmed.split(/\n(?=\s*\{)/);
        for (const ln of lines) {
          try {
            const p = JSON.parse(ln.trim()) as AgentAction;
            if (p && typeof p === "object" && typeof (p as AgentAction).type === "string") {
              actions.push({ id: aid(), action: p, status: "pending" });
            }
          } catch {
            // skip
          }
        }
      }
      return ""; // strip the block from displayed text
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { cleaned, actions };
}

export function isInternalAction(a: AgentAction): boolean {
  return (
    a.type === "create_task" ||
    a.type === "create_quest" ||
    a.type === "create_habit" ||
    a.type === "create_expense" ||
    a.type === "create_income"
  );
}

export function summarizeAction(a: AgentAction): string {
  switch (a.type) {
    case "create_task":
      return `Task: ${a.title}${a.dueAt ? " · due " + new Date(a.dueAt).toLocaleString() : ""}`;
    case "create_quest":
      return `Quest: ${a.title} · ${a.steps.length} step${a.steps.length === 1 ? "" : "s"}`;
    case "create_habit":
      return `Habit: ${a.title} · ${a.start}–${a.end}`;
    case "create_expense":
      return `Expense: ${a.amount} ${a.currency || ""} ${a.source ? "from " + a.source : ""}`;
    case "create_income":
      return `Income: ${a.amount} ${a.currency || ""} ${a.source ? "from " + a.source : ""}`;
    case "send_message":
      return `Message → ${a.contact || a.recipient || "unspecified"}${a.channel ? " via " + a.channel : ""}`;
    case "open_url":
      return `Open ${a.url}`;
  }
}

export function buildMessageUrl(a: SendMessageAction): { url: string | null; needsRecipient: boolean } {
  const body = encodeURIComponent(a.body || "");
  const subject = encodeURIComponent(a.subject || "");
  const r = (a.recipient || "").trim();
  const ch = a.channel || guessChannel(r);
  if (ch === "sms") {
    if (!r) return { url: null, needsRecipient: true };
    // Cross-platform SMS URI
    return { url: `sms:${r}${body ? `?body=${body}` : ""}`, needsRecipient: false };
  }
  if (ch === "whatsapp") {
    if (!r) return { url: `https://wa.me/?text=${body}`, needsRecipient: true };
    const num = r.replace(/[^\d+]/g, "").replace(/^\+/, "");
    return { url: `https://wa.me/${num}${body ? `?text=${body}` : ""}`, needsRecipient: !num };
  }
  if (ch === "email") {
    if (!r) return { url: null, needsRecipient: true };
    const q: string[] = [];
    if (subject) q.push(`subject=${subject}`);
    if (body) q.push(`body=${body}`);
    return { url: `mailto:${r}${q.length ? "?" + q.join("&") : ""}`, needsRecipient: false };
  }
  return { url: null, needsRecipient: !r };
}

function guessChannel(recipient: string): ActionChannel {
  if (!recipient) return "share";
  if (recipient.includes("@")) return "email";
  if (/^\+?\d[\d\s-]{6,}$/.test(recipient)) return "whatsapp";
  return "share";
}
