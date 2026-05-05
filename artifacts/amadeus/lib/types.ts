export type Difficulty = "trivial" | "easy" | "medium" | "hard" | "epic";

export interface Task {
  id: string;
  title: string;
  notes?: string;
  createdAt: number;
  dueAt?: number;
  difficulty: Difficulty;
  reward: number;
  status: "open" | "verifying" | "completed" | "failed";
  tags?: string[];
  block?: { start: string; end: string; color?: string };
  sernLevel?: 1 | 2 | 3 | 4 | 5;
  rank?: "C" | "B" | "A" | "S" | "SS" | "SSS";
  divergenceShift?: number;
}

export type HabitCategory = "work" | "health" | "personal" | "sleep" | "custom";
export type HabitRing = 1 | 2 | 3 | 4 | 5;

export interface Habit {
  id: string;
  title: string;
  start: string;
  end: string;
  color: string;
  weekdays: number[];
  reward: number;
  streak: number;
  lastCompleted?: string;
  category?: HabitCategory;
  ring?: HabitRing;
  soundProfile?: "lab_mode" | "focus" | "chill" | "silent";
  reminderMinutesBefore?: number;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  steps: { id: string; title: string; done: boolean }[];
  reward: number;
  createdAt: number;
  sernLevel?: 1 | 2 | 3 | 4 | 5;
  rank?: "C" | "B" | "A" | "S" | "SS" | "SSS";
  divergenceShift?: number;
  dmailSent?: boolean;
}

export interface FinanceEntry {
  id: string;
  ts: number;
  amount: number;
  currency: string;
  kind: "income" | "expense";
  source: string;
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
  actions?: import("./actions").ParsedAction[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  lastMessageAt: number;
  chat: ChatTurn[];
}

export type CognitiveMode = "focus" | "punishment" | "recovery" | "deepwork" | "idle" | "sern";

// ---- Legacy simple verification ----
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

// ---- Rich v3 verification ----
export interface VQ_MCQ {
  type: "mcq";
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  points: number;
  allowMultiple?: boolean;
}

export interface VQ_FillBlank {
  type: "fill_blank";
  id: string;
  sentenceBefore: string;
  sentenceAfter: string;
  correctAnswer: string;
  acceptedAliases: string[];
  points: number;
}

export interface VQ_MatchPairs {
  type: "match_pairs";
  id: string;
  prompt: string;
  leftItems: string[];
  rightItems: string[];
  correctPairs: number[];
  points: number;
}

export interface VQ_OrderSequence {
  type: "order_sequence";
  id: string;
  prompt: string;
  items: string[];
  correctOrder: number[];
  points: number;
}

export interface VQ_CustomAnswer {
  type: "custom_answer";
  id: string;
  question: string;
  rubric: string;
  minWords: number;
  points: number;
}

export interface VQ_TrueFalseFire {
  type: "true_false_fire";
  id: string;
  statements: { text: string; answer: boolean }[];
  timeLimit: number;
  points: number;
}

export type VerificationQuestion =
  | VQ_MCQ
  | VQ_FillBlank
  | VQ_MatchPairs
  | VQ_OrderSequence
  | VQ_CustomAnswer
  | VQ_TrueFalseFire;

export interface RichVerificationAnswer {
  questionId: string;
  userAnswer: unknown;
  pointsEarned: number;
  maxPoints: number;
}

export interface RichVerificationSession {
  taskId: string;
  taskTitle: string;
  taskNotes?: string;
  questions: VerificationQuestion[];
  currentQuestion: number;
  answers: RichVerificationAnswer[];
  totalPoints: number;
  earnedPoints: number;
  state: "analyzing" | "questions" | "judging" | "done";
  verdict?: "pass" | "fail";
  score?: number;
  comment?: string;
  startedAt: number;
}

// ---- Pokemon system ----
export type PokemonSpecies = "pikachu" | "bulbasaur" | "charmander" | "squirtle";
export type PokemonMood = "happy" | "neutral" | "sad" | "excited" | "sleeping";
export type PokemonBuff =
  | "focus_plus" | "spark"
  | "growth" | "synthesis"
  | "blaze" | "flame_charge"
  | "shell_armor" | "surf";

export interface PokemonState {
  species: PokemonSpecies;
  nickname: string;
  level: number;
  xp: number;
  xpToNext: number;
  hunger: number;
  affection: number;
  energy: number;
  evolutionStage: number;
  mood: PokemonMood;
  buffsActive: PokemonBuff[];
  totalPets: number;
  totalMissionsWitnessed: number;
  lastFedMs: number;
  lastPettedMs: number;
  birthTimestamp: number;
  unlocked: boolean;
}

// ---- Worldline system ----
export type WorldlineLabel = "α" | "β" | "γ" | "δ" | "ε" | "Steins;Gate";

export interface WorldlineState {
  divergence: number;
  label: WorldlineLabel;
  wish: string;
  onboarded: boolean;
}

// ---- Workspace ----
export interface WorkspaceNote {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  icon?: string;
  tags?: string[];
  pinned?: boolean;
}
