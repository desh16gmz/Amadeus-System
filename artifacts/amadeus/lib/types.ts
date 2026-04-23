export type Difficulty = "trivial" | "easy" | "medium" | "hard" | "epic";

export interface Task {
  id: string;
  title: string;
  notes?: string;
  createdAt: number;
  dueAt?: number;
  difficulty: Difficulty;
  reward: number; // tokens
  status: "open" | "verifying" | "completed" | "failed";
  tags?: string[];
  // Optional time-block (HH:mm) to surface on the timeline
  block?: { start: string; end: string; color?: string };
}

export interface Habit {
  id: string;
  title: string;
  // 24h time block
  start: string; // "16:00"
  end: string; // "17:00"
  color: string;
  weekdays: number[]; // 0-6
  reward: number;
  streak: number;
  lastCompleted?: string; // YYYY-MM-DD
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  steps: { id: string; title: string; done: boolean }[];
  reward: number;
  createdAt: number;
}

export interface FinanceEntry {
  id: string;
  ts: number;
  amount: number;
  currency: string;
  kind: "income" | "expense";
  source: string; // e.g. "NexPlus"
  category?: string;
  note?: string;
}

export interface RewardItem {
  id: string;
  title: string;
  cost: number;
  description?: string;
  iconKey?: string;
}

export interface ChatTurn {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  ts: number;
  provider?: string;
  pending?: boolean;
  meta?: { kind?: "verification" | "proactive" | "normal" | "system" | "action" };
  // Parsed agent-action payloads (after streaming completes). Internal actions
  // are auto-executed; external ones (send_message, open_url) wait for confirm.
  actions?: import("./actions").ParsedAction[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  lastMessageAt: number;
  chat: ChatTurn[];
}

export type CognitiveMode = "focus" | "punishment" | "recovery" | "deepwork" | "idle";

export interface VerificationSession {
  taskId: string;
  taskTitle: string;
  questions: string[];
  answers: string[];
  startedAt: number;
  state: "questions" | "judging" | "done";
  verdict?: "pass" | "fail";
  comment?: string;
}
