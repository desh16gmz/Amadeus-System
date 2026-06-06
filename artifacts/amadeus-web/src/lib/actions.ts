export type ActionChannel = "sms" | "whatsapp" | "email" | "share";
export type ActionDifficulty = "trivial" | "easy" | "medium" | "hard" | "epic";

export interface CreateTaskAction { type: "create_task"; title: string; notes?: string; difficulty?: ActionDifficulty; dueAt?: string; reward?: number; }
export interface CreateQuestAction { type: "create_quest"; title: string; description?: string; steps: string[]; reward?: number; }
export interface CreateHabitAction { type: "create_habit"; title: string; start: string; end: string; weekdays?: number[]; reward?: number; color?: string; }
export interface CreateExpenseAction { type: "create_expense" | "create_income"; amount: number; currency?: string; source?: string; category?: string; note?: string; }
export interface SendMessageAction { type: "send_message"; channel?: ActionChannel; recipient?: string; contact?: string; subject?: string; body: string; }
export interface OpenUrlAction { type: "open_url"; url: string; }
export interface SetTimerAction { type: "set_timer"; label: string; durationMinutes: number; taskId?: string | null; }

export type AgentAction = CreateTaskAction | CreateQuestAction | CreateHabitAction | CreateExpenseAction | SendMessageAction | OpenUrlAction | SetTimerAction;

export interface ParsedAction {
  id: string;
  action: AgentAction;
  status: "pending" | "executed" | "cancelled" | "failed";
  result?: string;
}

const ACTION_RE = /```action\s*\n([\s\S]*?)```/g;
let actionUid = 0;
function aid() { actionUid += 1; return `act_${Date.now().toString(36)}_${actionUid}`; }

export function parseActions(raw: string): { cleaned: string; actions: ParsedAction[] } {
  if (!raw || !raw.includes("```action")) return { cleaned: raw, actions: [] };
  const actions: ParsedAction[] = [];
  const cleaned = raw.replace(ACTION_RE, (_, body: string) => {
    const trimmed = body.trim();
    try {
      const parsed = JSON.parse(trimmed) as AgentAction;
      if (parsed && typeof parsed === "object" && typeof (parsed as AgentAction).type === "string") {
        actions.push({ id: aid(), action: parsed, status: "pending" });
      }
    } catch {
      const lines = trimmed.split(/\n(?=\s*\{)/);
      for (const ln of lines) {
        try {
          const p = JSON.parse(ln.trim()) as AgentAction;
          if (p && typeof p === "object" && typeof (p as AgentAction).type === "string") {
            actions.push({ id: aid(), action: p, status: "pending" });
          }
        } catch {}
      }
    }
    return "";
  }).replace(/\n{3,}/g, "\n\n").trim();
  return { cleaned, actions };
}

export function isInternalAction(a: AgentAction): boolean {
  return ["create_task","create_quest","create_habit","create_expense","create_income"].includes(a.type);
}

export function buildMessageUrl(a: SendMessageAction): { url: string | null; needsRecipient: boolean } {
  const recipient = a.recipient || a.contact || "";
  const body = encodeURIComponent(a.body || "");
  if (!recipient) return { url: null, needsRecipient: true };
  const ch = a.channel || "share";
  if (ch === "whatsapp") {
    const phone = recipient.replace(/\D/g, "");
    return { url: `https://wa.me/${phone}?text=${body}`, needsRecipient: false };
  }
  if (ch === "sms") {
    return { url: `sms:${recipient}?body=${body}`, needsRecipient: false };
  }
  if (ch === "email") {
    const sub = encodeURIComponent(a.subject || "");
    return { url: `mailto:${recipient}?subject=${sub}&body=${body}`, needsRecipient: false };
  }
  return { url: null, needsRecipient: false };
}

export function summarizeAction(a: AgentAction): string {
  switch (a.type) {
    case "create_task": return `Task: ${a.title}`;
    case "create_quest": return `Quest: ${a.title} · ${a.steps.length} steps`;
    case "create_habit": return `Habit: ${a.title} · ${a.start}–${a.end}`;
    case "create_expense": return `Expense: ${a.amount} ${a.currency || ""}`;
    case "create_income": return `Income: ${a.amount} ${a.currency || ""}`;
    case "send_message": return `Message → ${a.contact || a.recipient || "?"}`;
    case "open_url": return `Open ${a.url}`;
    case "set_timer": return `Timer: ${a.label} (${a.durationMinutes}m)`;
  }
}
