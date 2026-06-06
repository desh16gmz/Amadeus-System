import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { defaultSettings, oneShot, RouterSettings, streamChat, type ProviderId } from "@/lib/ai/router";
import { EconomyEvent, EconomyState, levelFromXP, rolloverIfNeeded, todayKey } from "@/lib/economy";
import { MemoryNode, recall, summarizeRecall } from "@/lib/memory";
import { loadJSON, saveJSON, uid } from "@/lib/storage";
import { AgentAction, ParsedAction, isInternalAction, parseActions } from "@/lib/actions";
import { ChatSession, ChatTurn, CognitiveMode, FinanceEntry, Habit, Mission, PokemonSpecies, PokemonState, RewardItem, RichVerificationSession, Task, VerificationSession, WorkspaceNote, WorldlineState } from "@/lib/types";
import { CUSTOM_ANSWER_JUDGE, KURISU_SYSTEM_PROMPT, PROACTIVE_PROMPT, VERIFICATION_RICH_PROMPT } from "@/constants/persona";
import { buildAnswer, makeRichSession, parseRichVerificationJSON, scoreQuestion, verdictMessage } from "@/lib/verification";
import { computeMood, makePokemon, xpToNext, evolutionStageForLevel } from "@/lib/pokemon";
import { checkMilestone, defaultWorldline, divergenceShiftForRank, labelFromDivergence, rankFromDifficulty } from "@/lib/worldline";

const KEY = {
  settings: "amadeus.settings.v1", chat: "amadeus.chat.v1", tasks: "amadeus.tasks.v1",
  habits: "amadeus.habits.v1", missions: "amadeus.missions.v1", finance: "amadeus.finance.v1",
  store: "amadeus.store.v1", economy: "amadeus.economy.v1", memory: "amadeus.memory.v1",
  mode: "amadeus.mode.v1", aiskills: "amadeus.aiskills.v1", pfp: "amadeus.pfp.v1",
  sessions: "amadeus.sessions.v1", currentSession: "amadeus.session.current.v1",
  pokemon: "amadeus.pokemon.v1", worldline: "amadeus.worldline.v1", notes: "amadeus.notes.v1",
};

function newSession(title = "New conversation"): ChatSession {
  const now = Date.now();
  return { id: uid(), title, createdAt: now, lastMessageAt: now, chat: [] };
}

export interface AiSkill { id: string; name: string; rank: string; level: number; fragments: number; xp: number; }

interface Ctx {
  ready: boolean;
  settings: RouterSettings; setSettings: (s: RouterSettings) => void;
  mode: CognitiveMode; setMode: (m: CognitiveMode) => void;
  chat: ChatTurn[]; sendUser: (text: string) => Promise<void>; pushSystem: (content: string, meta?: ChatTurn["meta"]) => void; abort: () => void; isStreaming: boolean;
  sessions: ChatSession[]; currentSessionId: string; createSession: () => string; switchSession: (id: string) => void; renameSession: (id: string, title: string) => void; deleteSession: (id: string) => void; clearCurrentSession: () => void;
  markActionExecuted: (turnId: string, actionId: string, result?: string) => void; cancelAction: (turnId: string, actionId: string) => void;
  activeProvider: ProviderId | null; voiceLevel: number;
  tasks: Task[]; addTask: (t: Omit<Task, "id"|"createdAt"|"status">) => void; updateTask: (id: string, patch: Partial<Task>) => void; removeTask: (id: string) => void; beginVerification: (id: string) => Promise<void>; verification: VerificationSession | null; answerVerification: (answer: string) => Promise<void>; cancelVerification: () => void; failTask: (id: string) => void;
  habits: Habit[]; addHabit: (h: Omit<Habit,"id"|"streak">) => void; updateHabit: (id: string, patch: Partial<Habit>) => void; removeHabit: (id: string) => void; toggleHabitToday: (id: string) => void;
  missions: Mission[]; addMission: (m: Omit<Mission,"id"|"createdAt">) => void; toggleMissionStep: (id: string, stepId: string) => void; removeMission: (id: string) => void;
  finance: FinanceEntry[]; addFinance: (e: Omit<FinanceEntry,"id"|"ts">) => void; removeFinance: (id: string) => void;
  store: RewardItem[]; addStoreItem: (r: Omit<RewardItem,"id">) => void; removeStoreItem: (id: string) => void; redeem: (id: string) => boolean;
  economy: EconomyState; memory: MemoryNode[];
  aiSkills: AiSkill[]; resetAiSkills: () => void; lastSkillAward: { ts: number; comment?: string; awarded: { name: string; rank: string; fragments: number }[] } | null;
  pfpUri: string | null; setPfpUri: (uri: string | null) => void;
  scores: { discipline: number; focus: number; productivity: number };
  pokemon: PokemonState | null; feedPokemon: () => void; petPokemon: () => void; unlockPokemon: (species: PokemonSpecies, nickname: string) => void; addPokemonXP: (amount: number) => void;
  worldline: WorldlineState; shiftDivergence: (amount: number, reason?: string) => void; setWorldlineWish: (wish: string) => void; completeOnboarding: () => void;
  richVerification: RichVerificationSession | null; beginRichVerification: (taskId: string) => Promise<void>; answerRichQuestion: (answer: unknown, timeBonus?: boolean) => Promise<void>; cancelRichVerification: () => void;
  notes: WorkspaceNote[]; addNote: (n: Omit<WorkspaceNote,"id"|"createdAt"|"updatedAt">) => void; editNote: (id: string, patch: Partial<WorkspaceNote>) => void; deleteNote: (id: string) => void;
}

const C = createContext<Ctx | null>(null);

const SEED_STORE: RewardItem[] = [
  { id: "rw1", title: "30 min Minecraft", cost: 30, iconKey: "game-controller" },
  { id: "rw2", title: "1 episode of anime", cost: 25, iconKey: "tv" },
  { id: "rw3", title: "15 min YouTube break", cost: 15, iconKey: "youtube" },
  { id: "rw4", title: "Junk food snack", cost: 40, iconKey: "fast-food" },
  { id: "rw5", title: "1 hour free time", cost: 60, iconKey: "time" },
];

function seedEconomy(): EconomyState {
  return { tokens: 0, xp: 0, level: 1, streak: 0, penaltyMultiplier: 1, lastReset: todayKey(), history: [] };
}

function rewardForDifficulty(d: Task["difficulty"]): number {
  switch (d) { case "trivial": return 5; case "easy": return 10; case "medium": return 20; case "hard": return 40; case "epic": return 80; }
}

function buildContextSnapshot(s: { tasks: Task[]; habits: Habit[]; missions: Mission[]; finance: FinanceEntry[]; economy: EconomyState; aiSkills: AiSkill[] }): string {
  const now = Date.now(); const t = todayKey();
  const open = s.tasks.filter((x) => x.status === "open");
  const overdue = open.filter((x) => x.dueAt && x.dueAt < now);
  const completedToday = s.tasks.filter((x) => x.status === "completed" && new Date(x.createdAt).toDateString() === new Date().toDateString());
  const habitDoneToday = s.habits.filter((h) => h.lastCompleted === t);
  const habitPending = s.habits.filter((h) => h.lastCompleted !== t);
  const last7 = now - 7 * 86400_000;
  const rf = s.finance.filter((f) => f.ts >= last7);
  const income7 = rf.filter((f) => f.kind === "income").reduce((a, b) => a + b.amount, 0);
  const expense7 = rf.filter((f) => f.kind === "expense").reduce((a, b) => a + b.amount, 0);
  const activeMissions = s.missions.filter((m) => m.steps.some((st) => !st.done));
  const topSkills = [...s.aiSkills].sort((a, b) => b.fragments - a.fragments).slice(0, 5);
  const lines = [
    "=== CURRENT STATE ===",
    `Tokens ${s.economy.tokens} · Level ${s.economy.level} · XP ${s.economy.xp} · Penalty x${s.economy.penaltyMultiplier} · Streak ${s.economy.streak}`,
    `Tasks: ${open.length} open${overdue.length ? ` (${overdue.length} OVERDUE)` : ""}, ${completedToday.length} done today`,
    open.length > 0 ? "Open tasks:\n" + open.slice(0, 5).map((x) => `  • [${x.difficulty}] ${x.title} (+${x.reward}t${x.dueAt ? " due " + new Date(x.dueAt).toLocaleString() : ""})`).join("\n") : "",
    `Habits: ${habitDoneToday.length}/${s.habits.length} done today${habitPending.length ? ". Pending: " + habitPending.slice(0, 4).map((h) => `${h.title}`).join(", ") : ""}`,
    activeMissions.length > 0 ? "Active missions:\n" + activeMissions.slice(0, 3).map((m) => `  • ${m.title} — ${m.steps.filter((st) => st.done).length}/${m.steps.length}`).join("\n") : "",
    rf.length > 0 ? `Finance (7d): +${income7} income / -${expense7} expense` : "",
    topSkills.length > 0 ? "Top skills:\n" + topSkills.map((sk) => `  • ${sk.name} — ${sk.rank} lv${sk.level}`).join("\n") : "",
    "=== END STATE ===",
  ];
  return lines.filter(Boolean).join("\n");
}

export function AmadeusProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettingsState] = useState<RouterSettings>(defaultSettings());
  const [mode, setModeState] = useState<CognitiveMode>("idle");
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [finance, setFinance] = useState<FinanceEntry[]>([]);
  const [store, setStore] = useState<RewardItem[]>(SEED_STORE);
  const [economy, setEconomy] = useState<EconomyState>(seedEconomy());
  const [memory, setMemory] = useState<MemoryNode[]>([]);
  const [verification, setVerification] = useState<VerificationSession | null>(null);
  const [aiSkills, setAiSkills] = useState<AiSkill[]>([]);
  const [lastSkillAward, setLastSkillAward] = useState<Ctx["lastSkillAward"]>(null);
  const [pfpUri, setPfpUriState] = useState<string | null>(null);
  const [pokemon, setPokemon] = useState<PokemonState | null>(null);
  const [worldline, setWorldlineState] = useState<WorldlineState>(defaultWorldline());
  const [richVerification, setRichVerification] = useState<RichVerificationSession | null>(null);
  const [notes, setNotes] = useState<WorkspaceNote[]>([]);
  const [isStreaming, setStreaming] = useState(false);
  const [activeProvider, setActiveProvider] = useState<ProviderId | null>(null);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const abortRef = useRef<(() => void) | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  const switchingRef = useRef(false);

  useEffect(() => {
    const s = loadJSON<RouterSettings>(KEY.settings, defaultSettings());
    const c = loadJSON<ChatTurn[]>(KEY.chat, []);
    const t = loadJSON<Task[]>(KEY.tasks, []);
    const h = loadJSON<Habit[]>(KEY.habits, []);
    const m = loadJSON<Mission[]>(KEY.missions, []);
    const f = loadJSON<FinanceEntry[]>(KEY.finance, []);
    const st = loadJSON<RewardItem[]>(KEY.store, SEED_STORE);
    const e = loadJSON<EconomyState>(KEY.economy, seedEconomy());
    const mem = loadJSON<MemoryNode[]>(KEY.memory, []);
    const md = loadJSON<CognitiveMode>(KEY.mode, "idle");
    const sk = loadJSON<AiSkill[]>(KEY.aiskills, []);
    const pf = loadJSON<string | null>(KEY.pfp, null);
    const sessRaw = loadJSON<ChatSession[]>(KEY.sessions, []);
    const curIdRaw = loadJSON<string>(KEY.currentSession, "");
    const pokeRaw = loadJSON<PokemonState | null>(KEY.pokemon, null);
    const wlRaw = loadJSON<WorldlineState>(KEY.worldline, defaultWorldline());
    const notesRaw = loadJSON<WorkspaceNote[]>(KEY.notes, []);

    const def = defaultSettings();
    const mergedProviders = def.providers.map((dp) => s.providers.find((p) => p.id === dp.id) || dp);
    setSettingsState({ ...def, ...s, providers: mergedProviders });

    let sess = sessRaw;
    if (!sess || sess.length === 0) {
      const first = newSession("Main");
      if (c && c.length) first.chat = c;
      sess = [first];
    }
    const cid = sess.find((x) => x.id === curIdRaw) ? curIdRaw : sess[0].id;
    setSessions(sess);
    setCurrentSessionId(cid);
    switchingRef.current = true;
    setChat(sess.find((x) => x.id === cid)!.chat);
    setTasks(t); setHabits(h); setMissions(m); setFinance(f);
    setStore(st.length ? st : SEED_STORE);
    setEconomy(rolloverIfNeeded(e));
    setMemory(mem); setModeState(md); setAiSkills(sk); setPfpUriState(pf);
    if (pokeRaw) setPokemon(pokeRaw);
    setWorldlineState(wlRaw ?? defaultWorldline());
    setNotes(notesRaw ?? []);
    setReady(true);
  }, []);

  useEffect(() => { if (ready) saveJSON(KEY.settings, settings); }, [ready, settings]);
  useEffect(() => {
    if (!ready) return;
    if (switchingRef.current) { switchingRef.current = false; return; }
    setSessions((prev) => prev.map((sess) => sess.id === currentSessionId ? { ...sess, chat: chat.slice(-200), lastMessageAt: chat.length ? chat[chat.length - 1].ts : sess.lastMessageAt } : sess));
  }, [ready, chat, currentSessionId]);
  useEffect(() => { if (ready) saveJSON(KEY.sessions, sessions); }, [ready, sessions]);
  useEffect(() => { if (ready) saveJSON(KEY.currentSession, currentSessionId); }, [ready, currentSessionId]);
  useEffect(() => { if (ready) saveJSON(KEY.tasks, tasks); }, [ready, tasks]);
  useEffect(() => { if (ready) saveJSON(KEY.habits, habits); }, [ready, habits]);
  useEffect(() => { if (ready) saveJSON(KEY.missions, missions); }, [ready, missions]);
  useEffect(() => { if (ready) saveJSON(KEY.finance, finance); }, [ready, finance]);
  useEffect(() => { if (ready) saveJSON(KEY.store, store); }, [ready, store]);
  useEffect(() => { if (ready) saveJSON(KEY.economy, economy); }, [ready, economy]);
  useEffect(() => { if (ready) saveJSON(KEY.memory, memory.slice(-500)); }, [ready, memory]);
  useEffect(() => { if (ready) saveJSON(KEY.mode, mode); }, [ready, mode]);
  useEffect(() => { if (ready) saveJSON(KEY.aiskills, aiSkills); }, [ready, aiSkills]);
  useEffect(() => { if (ready) saveJSON(KEY.pfp, pfpUri); }, [ready, pfpUri]);
  useEffect(() => { if (ready) saveJSON(KEY.pokemon, pokemon); }, [ready, pokemon]);
  useEffect(() => { if (ready) saveJSON(KEY.worldline, worldline); }, [ready, worldline]);
  useEffect(() => { if (ready) saveJSON(KEY.notes, notes); }, [ready, notes]);

  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => {
      setPokemon((p) => {
        if (!p || !p.unlocked) return p;
        const now = Date.now();
        const newHunger = Math.max(0, Math.round(p.hunger - (now - p.lastFedMs) / 3_600_000 * 2));
        const newAffection = Math.max(0, Math.round(p.affection - (now - p.lastPettedMs) / 3_600_000 * 1.5));
        return { ...p, hunger: newHunger, affection: newAffection, mood: computeMood(newHunger, newAffection, p.energy) };
      });
    }, 10 * 60_000);
    return () => clearInterval(interval);
  }, [ready]);

  const setSettings = useCallback((s: RouterSettings) => setSettingsState(s), []);
  const setMode = useCallback((m: CognitiveMode) => setModeState(m), []);

  const pushEconomy = useCallback((delta: number, reason: string, kind: EconomyEvent["kind"]) => {
    setEconomy((prev) => {
      const cur = rolloverIfNeeded(prev);
      const tokens = Math.max(0, cur.tokens + delta);
      const xp = kind === "reward" ? cur.xp + Math.max(0, delta) : cur.xp;
      const level = levelFromXP(xp);
      const ev: EconomyEvent = { id: uid(), ts: Date.now(), delta, reason, kind };
      return { ...cur, tokens, xp, level, history: [...cur.history.slice(-200), ev] };
    });
  }, []);

  const rememberNode = useCallback((kind: MemoryNode["kind"], text: string) => {
    setMemory((prev) => [...prev, { id: uid(), kind, text, ts: Date.now() }]);
  }, []);

  const pushSystem = useCallback((content: string, meta?: ChatTurn["meta"]) => {
    setChat((prev) => [...prev, { id: uid(), role: "system", content, ts: Date.now(), meta }]);
  }, []);

  const abort = useCallback(() => { abortRef.current?.(); abortRef.current = null; setStreaming(false); setVoiceLevel(0); }, []);

  const buildMessages = useCallback((userText: string, extraSystem?: string) => {
    const recalled = recall(memory, userText, 6);
    const memoryBlock = summarizeRecall(recalled);
    const systemBlocks = [KURISU_SYSTEM_PROMPT, `Current cognitive mode: ${mode.toUpperCase()}.`, buildContextSnapshot({ tasks, habits, missions, finance, economy, aiSkills }), memoryBlock || "", extraSystem || ""].filter(Boolean).join("\n\n");
    const recent = chat.filter((t) => t.role !== "system").slice(-12);
    return [
      { role: "system" as const, content: systemBlocks },
      ...recent.map((t) => ({ role: t.role === "assistant" ? "assistant" as const : "user" as const, content: t.content })),
      { role: "user" as const, content: userText },
    ];
  }, [memory, mode, economy, tasks, habits, missions, finance, aiSkills, chat]);

  const streamReply = useCallback(async (userText: string, extraSystem?: string, intent?: "speed" | "reason"): Promise<string> => {
    const id = uid();
    setChat((prev) => [...prev, { id, role: "assistant", content: "", ts: Date.now(), pending: true }]);
    setStreaming(true); setActiveProvider(null); setVoiceLevel(0.2);
    const messages = buildMessages(userText, extraSystem);
    let assembled = "";
    const handle = streamChat({ settings, messages, intent, onProvider: (p) => setActiveProvider(p), onChunk: (delta) => { assembled += delta; setVoiceLevel(0.4 + Math.random() * 0.6); setChat((prev) => prev.map((m) => m.id === id ? { ...m, content: assembled } : m)); } });
    abortRef.current = handle.abort;
    try {
      const { provider } = await handle.done;
      const { cleaned, actions } = parseActions(assembled);
      setChat((prev) => prev.map((m) => m.id === id ? { ...m, pending: false, provider, content: cleaned, actions: actions.length ? actions : undefined } : m));
      rememberNode("conversation", `Desh: ${userText}\nKurisu: ${cleaned}`);
      return cleaned;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setChat((prev) => prev.map((m) => m.id === id ? { ...m, pending: false, content: assembled || `[AMADEUS link disrupted] ${msg}\n\nConfigure at least one provider in Settings.` } : m));
      return assembled;
    } finally { setStreaming(false); setActiveProvider(null); setVoiceLevel(0); abortRef.current = null; }
  }, [settings, buildMessages, rememberNode]);

  const sendUser = useCallback(async (text: string) => {
    const trimmed = text.trim(); if (!trimmed) return;
    setChat((prev) => [...prev, { id: uid(), role: "user", content: trimmed, ts: Date.now() }]);
    setSessions((prev) => prev.map((s) => { if (s.id !== currentSessionId) return s; const hasUser = s.chat.some((t) => t.role === "user"); if (hasUser || (s.title && s.title !== "New conversation" && s.title !== "Main")) return s; return { ...s, title: trimmed.slice(0, 40) + (trimmed.length > 40 ? "…" : "") }; }));
    await streamReply(trimmed);
  }, [streamReply, currentSessionId]);

  const createSession = useCallback(() => {
    const ns = newSession("New conversation");
    setSessions((prev) => [ns, ...prev]);
    switchingRef.current = true; setCurrentSessionId(ns.id); setChat([]);
    return ns.id;
  }, []);

  const switchSession = useCallback((id: string) => {
    if (id === currentSessionId) return;
    setSessions((prev) => prev.map((s) => s.id === currentSessionId ? { ...s, chat: chat.slice(-200), lastMessageAt: Date.now() } : s));
    const target = sessions.find((s) => s.id === id); if (!target) return;
    switchingRef.current = true; setCurrentSessionId(id); setChat(target.chat);
  }, [currentSessionId, chat, sessions]);

  const renameSession = useCallback((id: string, title: string) => setSessions((prev) => prev.map((s) => s.id === id ? { ...s, title: title.trim() || s.title } : s)), []);

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) { const ns = newSession("Main"); switchingRef.current = true; setCurrentSessionId(ns.id); setChat([]); return [ns]; }
      if (id === currentSessionId) { const next = remaining[0]; switchingRef.current = true; setCurrentSessionId(next.id); setChat(next.chat); }
      return remaining;
    });
  }, [currentSessionId]);

  const clearCurrentSession = useCallback(() => { switchingRef.current = true; setChat([]); }, []);

  const markActionExecuted = useCallback((turnId: string, actionId: string, result?: string) => {
    setChat((prev) => prev.map((turn) => turn.id !== turnId ? turn : { ...turn, actions: turn.actions?.map((a) => a.id === actionId ? { ...a, status: "executed" as const, result } : a) }));
  }, []);

  const cancelAction = useCallback((turnId: string, actionId: string) => {
    setChat((prev) => prev.map((turn) => turn.id !== turnId ? turn : { ...turn, actions: turn.actions?.map((a) => a.id === actionId ? { ...a, status: "cancelled" as const } : a) }));
  }, []);

  const addTask = useCallback((t: Omit<Task, "id"|"createdAt"|"status">) => setTasks((prev) => [{ ...t, id: uid(), createdAt: Date.now(), status: "open" }, ...prev]), []);
  const updateTask = useCallback((id: string, patch: Partial<Task>) => setTasks((prev) => prev.map((t) => t.id === id ? { ...t, ...patch } : t)), []);
  const removeTask = useCallback((id: string) => setTasks((prev) => prev.filter((t) => t.id !== id)), []);
  const failTask = useCallback((id: string) => { const task = tasks.find((t) => t.id === id); if (!task) return; const penalty = -Math.ceil(task.reward * 0.5 * economy.penaltyMultiplier); pushEconomy(penalty, `Failed: ${task.title}`, "penalty"); setEconomy((p) => ({ ...p, penaltyMultiplier: p.penaltyMultiplier + 1 })); updateTask(id, { status: "failed" }); }, [tasks, economy.penaltyMultiplier, pushEconomy, updateTask]);

  const beginVerification = useCallback(async (id: string) => {}, []);
  const answerVerification = useCallback(async (answer: string) => {}, []);
  const cancelVerification = useCallback(() => setVerification(null), []);

  const addPokemonXP = useCallback((amount: number) => {
    setPokemon((p) => {
      if (!p || !p.unlocked) return p;
      const xp = p.xp + amount;
      const xtn = xpToNext(p.level);
      if (xp >= xtn) { const newLevel = p.level + 1; const stage = evolutionStageForLevel(newLevel); return { ...p, xp: xp - xtn, level: newLevel, xpToNext: xpToNext(newLevel), evolutionStage: stage }; }
      return { ...p, xp };
    });
  }, []);

  const feedPokemon = useCallback(() => setPokemon((p) => p && p.unlocked ? { ...p, hunger: Math.min(100, p.hunger + 30), energy: Math.min(100, p.energy + 10), lastFedMs: Date.now(), mood: computeMood(Math.min(100, p.hunger + 30), p.affection, Math.min(100, p.energy + 10)) } : p), []);
  const petPokemon = useCallback(() => setPokemon((p) => p && p.unlocked ? { ...p, affection: Math.min(100, p.affection + 20), totalPets: p.totalPets + 1, lastPettedMs: Date.now(), mood: computeMood(p.hunger, Math.min(100, p.affection + 20), p.energy) } : p), []);
  const unlockPokemon = useCallback((species: PokemonSpecies, nickname: string) => { setPokemon(makePokemon(species, nickname)); }, []);

  const beginRichVerification = useCallback(async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId); if (!task) return;
    updateTask(taskId, { status: "verifying" });
    setRichVerification({ taskId, taskTitle: task.title, taskNotes: task.notes, questions: [], currentQuestion: 0, answers: [], totalPoints: 100, earnedPoints: 0, state: "analyzing", startedAt: Date.now() });
    try {
      const text = await oneShot({ settings, messages: [{ role: "system", content: KURISU_SYSTEM_PROMPT }, { role: "user", content: VERIFICATION_RICH_PROMPT(task.title, task.notes || "") }], intent: "reason" });
      const questions = parseRichVerificationJSON(text);
      if (!questions || questions.length === 0) { setRichVerification(null); updateTask(taskId, { status: "open" }); pushSystem("Verification generation failed. Task reset to open."); return; }
      setRichVerification(makeRichSession(taskId, task.title, task.notes, questions));
    } catch { setRichVerification(null); updateTask(taskId, { status: "open" }); pushSystem("Verification generation failed. Check your AI provider settings."); }
  }, [tasks, settings, updateTask, pushSystem]);

  const answerRichQuestion = useCallback(async (answer: unknown, timeBonus = false) => {
    if (!richVerification || richVerification.state !== "questions") return;
    const q = richVerification.questions[richVerification.currentQuestion];
    if (!q) return;

    let pointsEarned = 0;
    if (q.type === "custom_answer") {
      setRichVerification((prev) => prev ? { ...prev, state: "judging" } : null);
      try {
        const text = await oneShot({ settings, messages: [{ role: "system", content: KURISU_SYSTEM_PROMPT }, { role: "user", content: CUSTOM_ANSWER_JUDGE(q.question, q.rubric, String(answer)) }], intent: "speed" });
        try { const j = JSON.parse(text.trim()); pointsEarned = Math.round((Number(j.score) || 0) / 100 * q.points); } catch {}
      } catch {}
    } else {
      pointsEarned = scoreQuestion(q, answer, timeBonus);
    }

    const newAnswer = buildAnswer(q, answer, timeBonus);
    newAnswer.pointsEarned = pointsEarned;
    const newAnswers = [...richVerification.answers, newAnswer];
    const newEarned = richVerification.earnedPoints + pointsEarned;
    const nextQ = richVerification.currentQuestion + 1;

    if (nextQ >= richVerification.questions.length) {
      const task = tasks.find((t) => t.id === richVerification.taskId);
      const score = Math.round((newEarned / richVerification.totalPoints) * 100);
      const verdict: "pass" | "fail" = score >= 60 ? "pass" : "fail";
      const comment = verdictMessage(score);
      if (task && verdict === "pass") {
        pushEconomy(task.reward, `Reward: ${task.title}`, "reward");
        updateTask(task.id, { status: "completed" });
        rememberNode("task", `Verified: ${task.title} — score ${score}%. +${task.reward}t`);
        const rank = rankFromDifficulty(task.difficulty);
        const shift = divergenceShiftForRank(rank);
        setWorldlineState((prev) => { const next = Math.min(1.5, prev.divergence + shift); return { ...prev, divergence: next, label: labelFromDivergence(next) }; });
        addPokemonXP(task.reward / 2);
      } else if (task) {
        const penalty = -Math.ceil(task.reward * 0.5 * economy.penaltyMultiplier);
        pushEconomy(penalty, `Verification failed: ${task.title}`, "penalty");
        setEconomy((prev) => ({ ...prev, penaltyMultiplier: prev.penaltyMultiplier + 1 }));
        updateTask(task.id, { status: "failed" });
      }
      pushSystem(`Verification complete: ${score}% — ${verdict.toUpperCase()}. ${comment}`);
      setRichVerification((prev) => prev ? { ...prev, state: "done", verdict, score, comment, earnedPoints: newEarned, answers: newAnswers } : null);
      setTimeout(() => setRichVerification(null), 8000);
    } else {
      setRichVerification((prev) => prev ? { ...prev, answers: newAnswers, earnedPoints: newEarned, currentQuestion: nextQ, state: "questions" } : null);
    }
  }, [richVerification, tasks, settings, economy.penaltyMultiplier, pushEconomy, updateTask, pushSystem, rememberNode, addPokemonXP]);

  const cancelRichVerification = useCallback(() => {
    if (richVerification) updateTask(richVerification.taskId, { status: "open" });
    setRichVerification(null);
  }, [richVerification, updateTask]);

  const shiftDivergence = useCallback((amount: number, reason?: string) => {
    setWorldlineState((prev) => {
      const next = Math.min(1.5, Math.max(0, prev.divergence + amount));
      const label = labelFromDivergence(next);
      const msg = checkMilestone(prev.divergence, next);
      if (msg) setTimeout(() => pushSystem(`[WORLDLINE] ${msg}`), 100);
      return { ...prev, divergence: next, label };
    });
  }, [pushSystem]);

  const setWorldlineWish = useCallback((wish: string) => setWorldlineState((prev) => ({ ...prev, wish })), []);
  const completeOnboarding = useCallback(() => setWorldlineState((prev) => ({ ...prev, onboarded: true })), []);

  const addHabit = useCallback((h: Omit<Habit,"id"|"streak">) => setHabits((prev) => [{ ...h, id: uid(), streak: 0 }, ...prev]), []);
  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => setHabits((prev) => prev.map((h) => h.id === id ? { ...h, ...patch } : h)), []);
  const removeHabit = useCallback((id: string) => setHabits((prev) => prev.filter((h) => h.id !== id)), []);
  const toggleHabitToday = useCallback((id: string) => {
    const t = todayKey();
    setHabits((prev) => prev.map((h) => { if (h.id !== id) return h; if (h.lastCompleted === t) return { ...h, lastCompleted: undefined, streak: Math.max(0, h.streak - 1) }; pushEconomy(h.reward, `Habit: ${h.title}`, "reward"); return { ...h, lastCompleted: t, streak: h.streak + 1 }; }));
  }, [pushEconomy]);

  const addMission = useCallback((m: Omit<Mission,"id"|"createdAt">) => setMissions((prev) => [{ ...m, id: uid(), createdAt: Date.now() }, ...prev]), []);
  const toggleMissionStep = useCallback((id: string, stepId: string) => {
    setMissions((prev) => prev.map((m) => { if (m.id !== id) return m; const steps = m.steps.map((s) => s.id === stepId ? { ...s, done: !s.done } : s); const allDone = steps.every((s) => s.done); const wasAllDone = m.steps.every((s) => s.done); if (allDone && !wasAllDone) pushEconomy(m.reward, `Mission complete: ${m.title}`, "reward"); return { ...m, steps }; }));
  }, [pushEconomy]);
  const removeMission = useCallback((id: string) => setMissions((prev) => prev.filter((m) => m.id !== id)), []);

  const addFinance = useCallback((e: Omit<FinanceEntry,"id"|"ts">) => setFinance((prev) => [{ ...e, id: uid(), ts: Date.now() }, ...prev]), []);
  const removeFinance = useCallback((id: string) => setFinance((prev) => prev.filter((e) => e.id !== id)), []);

  const addStoreItem = useCallback((r: Omit<RewardItem,"id">) => setStore((prev) => [...prev, { ...r, id: uid() }]), []);
  const removeStoreItem = useCallback((id: string) => setStore((prev) => prev.filter((r) => r.id !== id)), []);
  const redeem = useCallback((id: string): boolean => {
    const item = store.find((r) => r.id === id); if (!item) return false;
    if (economy.tokens < item.cost) return false;
    pushEconomy(-item.cost, `Redeemed: ${item.title}`, "spend");
    pushSystem(`Redeemed "${item.title}" for ${item.cost} tokens.`);
    return true;
  }, [store, economy.tokens, pushEconomy, pushSystem]);

  const addNote = useCallback((n: Omit<WorkspaceNote,"id"|"createdAt"|"updatedAt">) => { const now = Date.now(); setNotes((prev) => [{ ...n, id: uid(), createdAt: now, updatedAt: now }, ...prev]); }, []);
  const editNote = useCallback((id: string, patch: Partial<WorkspaceNote>) => setNotes((prev) => prev.map((n) => n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)), []);
  const deleteNote = useCallback((id: string) => setNotes((prev) => prev.filter((n) => n.id !== id)), []);

  const executeInternal = useCallback((a: AgentAction): string => {
    switch (a.type) {
      case "create_task": { const diff = (a.difficulty || "medium") as Task["difficulty"]; const dueAt = a.dueAt ? new Date(a.dueAt).getTime() : undefined; const reward = a.reward ?? rewardForDifficulty(diff); addTask({ title: a.title, notes: a.notes, difficulty: diff, reward, dueAt: dueAt && !isNaN(dueAt) ? dueAt : undefined }); return `Task created (+${reward}t)`; }
      case "create_quest": { const reward = a.reward ?? 50; addMission({ title: a.title, description: a.description || "", steps: a.steps.map((s) => ({ id: uid(), title: s, done: false })), reward }); return `Quest created`; }
      case "create_habit": { const reward = a.reward ?? 8; addHabit({ title: a.title, start: a.start, end: a.end, color: a.color || "#e63946", weekdays: a.weekdays && a.weekdays.length ? a.weekdays : [0,1,2,3,4,5,6], reward, lastCompleted: undefined }); return `Habit added`; }
      case "create_expense": case "create_income": { addFinance({ amount: Math.abs(Number(a.amount) || 0), currency: a.currency || "INR", kind: a.type === "create_expense" ? "expense" : "income", source: a.source || "Manual", category: a.category, note: a.note }); return `Logged ${a.type === "create_expense" ? "expense" : "income"}`; }
      default: return "";
    }
  }, [addTask, addMission, addHabit, addFinance]);

  useEffect(() => {
    if (!ready) return;
    let mutated = false;
    const next = chat.map((turn) => {
      if (turn.role !== "assistant" || !turn.actions?.length) return turn;
      const newActions = turn.actions.map((pa) => {
        if (pa.status !== "pending" || !isInternalAction(pa.action)) return pa;
        try { const result = executeInternal(pa.action); mutated = true; return { ...pa, status: "executed" as const, result }; }
        catch (e: unknown) { mutated = true; return { ...pa, status: "failed" as const, result: e instanceof Error ? e.message : String(e) }; }
      });
      return { ...turn, actions: newActions };
    });
    if (mutated) setChat(next);
  }, [ready, chat, executeInternal]);

  const lastUserActivity = useRef<number>(Date.now());
  const lastNudgeRef = useRef<number>(Date.now());
  useEffect(() => { if (!ready) return; const lastUser = [...chat].reverse().find((m) => m.role === "user"); if (lastUser) lastUserActivity.current = lastUser.ts; }, [ready, chat]);

  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(async () => {
      setEconomy((p) => rolloverIfNeeded(p));
      const now = Date.now(); if (isStreaming) return;
      const overdue = tasks.filter((t) => t.status === "open" && t.dueAt && t.dueAt < now);
      const d = new Date(); const hh = String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0"); const dow = d.getDay(); const t = todayKey();
      const inWindow = habits.find((h) => h.weekdays.includes(dow) && h.start <= hh && hh < h.end && h.lastCompleted !== t);
      const idleMs = now - lastUserActivity.current;
      const shouldNudge = (overdue.length > 0 && now - lastNudgeRef.current > 4 * 60_000) || (inWindow && now - lastNudgeRef.current > 5 * 60_000) || (idleMs > 8 * 60_000 && now - lastNudgeRef.current > 8 * 60_000);
      if (!shouldNudge) return;
      const enabled = settings.providers.some((p) => p.enabled && (p.apiKey || p.id === "ollama" || p.id === "custom"));
      if (!enabled) return;
      lastNudgeRef.current = now;
      const ctx = [`Mode: ${mode}.`, `Tokens: ${economy.tokens}, level ${economy.level}.`, overdue.length > 0 ? `Overdue (${overdue.length}): ${overdue.slice(0,3).map((x) => x.title).join(", ")}.` : "No overdue tasks.", inWindow ? `Habit window active: ${inWindow.title}.` : "", `Idle ~${Math.round(idleMs/60_000)} min.`].filter(Boolean).join(" ");
      try {
        const text = await oneShot({ settings, intent: "speed", messages: [{ role: "system", content: KURISU_SYSTEM_PROMPT }, { role: "user", content: PROACTIVE_PROMPT(ctx) }] });
        const cleaned = text.trim().replace(/^["']|["']$/g,"");
        if (cleaned && cleaned.toUpperCase() !== "SKIP" && cleaned.length < 400) { setChat((prev) => [...prev, { id: uid(), role: "assistant", content: cleaned, ts: Date.now(), meta: { kind: "proactive" } }]); }
      } catch {}
    }, 60_000);
    return () => clearInterval(interval);
  }, [ready, isStreaming, tasks, habits, mode, economy, settings]);

  const scores = useMemo(() => {
    const total = tasks.length || 1; const completed = tasks.filter((t) => t.status === "completed").length; const failed = tasks.filter((t) => t.status === "failed").length;
    const productivity = Math.round((completed / total) * 100);
    const discipline = Math.max(0, Math.round(100 - failed * 8 - (economy.penaltyMultiplier - 1) * 10));
    const habitConsistency = habits.length ? Math.round((habits.filter((h) => h.lastCompleted === todayKey()).length / habits.length) * 100) : 50;
    const focus = Math.round((discipline + habitConsistency) / 2);
    return { discipline, focus, productivity };
  }, [tasks, habits, economy.penaltyMultiplier]);

  const resetAiSkills = useCallback(() => { setAiSkills([]); setLastSkillAward(null); pushSystem("Skill ledger reset to zero."); }, [pushSystem]);
  const setPfpUri = useCallback((uri: string | null) => setPfpUriState(uri), []);

  const value: Ctx = {
    ready, settings, setSettings, mode, setMode, chat, sendUser, pushSystem, abort, isStreaming, activeProvider, voiceLevel,
    tasks, addTask, updateTask, removeTask, beginVerification, verification, answerVerification, cancelVerification, failTask,
    habits, addHabit, updateHabit, removeHabit, toggleHabitToday,
    missions, addMission, toggleMissionStep, removeMission,
    finance, addFinance, removeFinance, store, addStoreItem, removeStoreItem, redeem,
    economy, memory, scores, aiSkills, resetAiSkills, lastSkillAward, pfpUri, setPfpUri,
    sessions, currentSessionId, createSession, switchSession, renameSession, deleteSession, clearCurrentSession,
    markActionExecuted, cancelAction,
    pokemon, feedPokemon, petPokemon, unlockPokemon, addPokemonXP,
    worldline, shiftDivergence, setWorldlineWish, completeOnboarding,
    richVerification, beginRichVerification, answerRichQuestion, cancelRichVerification,
    notes, addNote, editNote, deleteNote,
  };

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useAmadeus(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useAmadeus outside provider");
  return v;
}
