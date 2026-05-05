import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  defaultSettings,
  oneShot,
  RouterSettings,
  streamChat,
  type ProviderId,
} from "@/lib/ai/router";
import { EconomyEvent, EconomyState, levelFromXP, rolloverIfNeeded, todayKey } from "@/lib/economy";
import { MemoryNode, recall, summarizeRecall } from "@/lib/memory";
import { AiSkill, applyAssessment, parseAssessmentJson } from "@/lib/skills";
import { loadJSON, saveJSON, uid } from "@/lib/storage";
import { AgentAction, ParsedAction, isInternalAction, parseActions } from "@/lib/actions";
import {
  ChatSession,
  ChatTurn,
  CognitiveMode,
  FinanceEntry,
  Habit,
  Mission,
  PokemonSpecies,
  PokemonState,
  RewardItem,
  RichVerificationSession,
  Task,
  VerificationQuestion,
  VerificationSession,
  WorkspaceNote,
  WorldlineState,
} from "@/lib/types";
import { CUSTOM_ANSWER_JUDGE, DMAIL_PROMPT, KURISU_SYSTEM_PROMPT, PROACTIVE_PROMPT, SKILL_ASSESS_PROMPT, VERIFICATION_JUDGE, VERIFICATION_PROMPT, VERIFICATION_RICH_PROMPT } from "@/constants/persona";
import * as ExpoLinking from "expo-linking";
import { buildAnswer, computeFinalScore, makeRichSession, parseRichVerificationJSON, scoreQuestion, verdictMessage } from "@/lib/verification";
import { computeMood, makePokemon, xpToNext, evolutionStageForLevel } from "@/lib/pokemon";
import { checkMilestone, defaultWorldline, divergenceShiftForRank, labelFromDivergence, rankFromDifficulty } from "@/lib/worldline";

const KEY = {
  settings: "amadeus.settings.v1",
  chat: "amadeus.chat.v1",
  tasks: "amadeus.tasks.v1",
  habits: "amadeus.habits.v1",
  missions: "amadeus.missions.v1",
  finance: "amadeus.finance.v1",
  store: "amadeus.store.v1",
  economy: "amadeus.economy.v1",
  memory: "amadeus.memory.v1",
  mode: "amadeus.mode.v1",
  aiskills: "amadeus.aiskills.v1",
  pfp: "amadeus.pfp.v1",
  sessions: "amadeus.sessions.v1",
  currentSession: "amadeus.session.current.v1",
  pokemon: "amadeus.pokemon.v1",
  worldline: "amadeus.worldline.v1",
  notes: "amadeus.notes.v1",
};

function newSession(title = "New conversation"): ChatSession {
  const now = Date.now();
  return { id: uid(), title, createdAt: now, lastMessageAt: now, chat: [] };
}

interface Ctx {
  ready: boolean;
  settings: RouterSettings;
  setSettings: (s: RouterSettings) => void;
  mode: CognitiveMode;
  setMode: (m: CognitiveMode) => void;

  chat: ChatTurn[];
  sendUser: (text: string) => Promise<void>;
  pushSystem: (content: string, meta?: ChatTurn["meta"]) => void;
  abort: () => void;
  isStreaming: boolean;

  // sessions
  sessions: ChatSession[];
  currentSessionId: string;
  createSession: () => string;
  switchSession: (id: string) => void;
  renameSession: (id: string, title: string) => void;
  deleteSession: (id: string) => void;
  clearCurrentSession: () => void;

  // agent action handling
  markActionExecuted: (turnId: string, actionId: string, result?: string) => void;
  cancelAction: (turnId: string, actionId: string) => void;
  activeProvider: ProviderId | null;
  voiceLevel: number; // 0..1, drives the mouth graph

  tasks: Task[];
  addTask: (t: Omit<Task, "id" | "createdAt" | "status">) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  beginVerification: (id: string) => Promise<void>;
  verification: VerificationSession | null;
  answerVerification: (answer: string) => Promise<void>;
  cancelVerification: () => void;
  failTask: (id: string) => void;

  habits: Habit[];
  addHabit: (h: Omit<Habit, "id" | "streak">) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  removeHabit: (id: string) => void;
  toggleHabitToday: (id: string) => void;

  missions: Mission[];
  addMission: (m: Omit<Mission, "id" | "createdAt">) => void;
  toggleMissionStep: (id: string, stepId: string) => void;
  removeMission: (id: string) => void;

  finance: FinanceEntry[];
  addFinance: (e: Omit<FinanceEntry, "id" | "ts">) => void;
  removeFinance: (id: string) => void;

  store: RewardItem[];
  addStoreItem: (r: Omit<RewardItem, "id">) => void;
  removeStoreItem: (id: string) => void;
  redeem: (id: string) => boolean;

  economy: EconomyState;

  memory: MemoryNode[];

  // AI-driven skill engine (LifeRPG)
  aiSkills: AiSkill[];
  resetAiSkills: () => void;
  lastSkillAward: { ts: number; comment?: string; awarded: { name: string; rank: string; fragments: number }[] } | null;

  // Custom overlay avatar
  pfpUri: string | null;
  setPfpUri: (uri: string | null) => void;

  // discipline scores (derived)
  scores: { discipline: number; focus: number; productivity: number };

  // v3: Pokemon companion
  pokemon: PokemonState | null;
  feedPokemon: () => void;
  petPokemon: () => void;
  unlockPokemon: (species: PokemonSpecies, nickname: string) => void;
  addPokemonXP: (amount: number) => void;

  // v3: Worldline
  worldline: WorldlineState;
  shiftDivergence: (amount: number, reason?: string) => void;
  setWorldlineWish: (wish: string) => void;
  completeOnboarding: () => void;

  // v3: Rich verification
  richVerification: RichVerificationSession | null;
  beginRichVerification: (taskId: string) => Promise<void>;
  answerRichQuestion: (answer: unknown, timeBonus?: boolean) => Promise<void>;
  cancelRichVerification: () => void;

  // v3: Workspace notes
  notes: WorkspaceNote[];
  addNote: (n: Omit<WorkspaceNote, "id" | "createdAt" | "updatedAt">) => void;
  editNote: (id: string, patch: Partial<WorkspaceNote>) => void;
  deleteNote: (id: string) => void;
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
  return {
    tokens: 0,
    xp: 0,
    level: 1,
    streak: 0,
    penaltyMultiplier: 1,
    lastReset: todayKey(),
    history: [],
  };
}

function buildContextSnapshot(s: {
  tasks: Task[];
  habits: Habit[];
  missions: Mission[];
  finance: FinanceEntry[];
  economy: EconomyState;
  aiSkills: AiSkill[];
}): string {
  const now = Date.now();
  const t = todayKey();
  const open = s.tasks.filter((x) => x.status === "open");
  const overdue = open.filter((x) => x.dueAt && x.dueAt < now);
  const completedToday = s.tasks.filter(
    (x) => x.status === "completed" && new Date(x.createdAt).toDateString() === new Date().toDateString()
  );
  const failedToday = s.tasks.filter(
    (x) => x.status === "failed" && new Date(x.createdAt).toDateString() === new Date().toDateString()
  );
  const habitDoneToday = s.habits.filter((h) => h.lastCompleted === t);
  const habitPending = s.habits.filter((h) => h.lastCompleted !== t);
  const last7 = now - 7 * 86400_000;
  const recentFinance = s.finance.filter((f) => f.ts >= last7);
  const income7 = recentFinance.filter((f) => f.kind === "income").reduce((a, b) => a + b.amount, 0);
  const expense7 = recentFinance.filter((f) => f.kind === "expense").reduce((a, b) => a + b.amount, 0);
  const activeMissions = s.missions.filter((m) => m.steps.some((st) => !st.done));
  const topSkills = [...s.aiSkills].sort((a, b) => b.fragments - a.fragments).slice(0, 5);

  const lines: string[] = [];
  lines.push("=== CURRENT STATE (refer to this when Desh asks about his data) ===");
  lines.push(`Tokens ${s.economy.tokens} · Level ${s.economy.level} · XP ${s.economy.xp} · Penalty x${s.economy.penaltyMultiplier} · Streak ${s.economy.streak}`);
  lines.push(
    `Tasks: ${open.length} open${overdue.length ? ` (${overdue.length} OVERDUE)` : ""}, ${completedToday.length} done today, ${failedToday.length} failed today`
  );
  if (open.length > 0) {
    const top = open.slice(0, 5).map((x) => {
      const due = x.dueAt ? ` due ${new Date(x.dueAt).toLocaleString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" })}` : "";
      return `  • [${x.difficulty}] ${x.title} (+${x.reward}t${due})`;
    });
    lines.push("Open tasks:\n" + top.join("\n"));
  }
  lines.push(`Habits: ${habitDoneToday.length}/${s.habits.length} done today${habitPending.length ? ". Pending: " + habitPending.slice(0, 4).map((h) => `${h.title} (${h.start}-${h.end})`).join(", ") : ""}`);
  if (activeMissions.length > 0) {
    lines.push(
      "Active quests/missions:\n" +
        activeMissions.slice(0, 3).map((m) => {
          const done = m.steps.filter((st) => st.done).length;
          return `  • ${m.title} — ${done}/${m.steps.length} steps`;
        }).join("\n")
    );
  }
  if (recentFinance.length > 0) {
    lines.push(`Finance (last 7d): +${income7} income / -${expense7} expense across ${recentFinance.length} entries`);
  }
  if (topSkills.length > 0) {
    lines.push(
      "Top skills:\n" +
        topSkills.map((sk) => `  • ${sk.name} — ${sk.rank} lv${sk.level} (${sk.fragments} frags)`).join("\n")
    );
  }
  lines.push("=== END STATE ===");
  return lines.join("\n");
}

function rewardForDifficulty(d: Task["difficulty"]): number {
  switch (d) {
    case "trivial": return 5;
    case "easy": return 10;
    case "medium": return 20;
    case "hard": return 40;
    case "epic": return 80;
  }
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

  // ---------- bootstrap ----------
  useEffect(() => {
    (async () => {
      const [s, c, t, h, m, f, st, e, mem, md, sk, pf, sessRaw, curIdRaw, pokeRaw, wlRaw, notesRaw] = await Promise.all([
        loadJSON<RouterSettings>(KEY.settings, defaultSettings()),
        loadJSON<ChatTurn[]>(KEY.chat, []),
        loadJSON<Task[]>(KEY.tasks, []),
        loadJSON<Habit[]>(KEY.habits, []),
        loadJSON<Mission[]>(KEY.missions, []),
        loadJSON<FinanceEntry[]>(KEY.finance, []),
        loadJSON<RewardItem[]>(KEY.store, SEED_STORE),
        loadJSON<EconomyState>(KEY.economy, seedEconomy()),
        loadJSON<MemoryNode[]>(KEY.memory, []),
        loadJSON<CognitiveMode>(KEY.mode, "idle"),
        loadJSON<AiSkill[]>(KEY.aiskills, []),
        loadJSON<string | null>(KEY.pfp, null),
        loadJSON<ChatSession[]>(KEY.sessions, []),
        loadJSON<string>(KEY.currentSession, ""),
        loadJSON<PokemonState | null>(KEY.pokemon, null),
        loadJSON<WorldlineState>(KEY.worldline, defaultWorldline()),
        loadJSON<WorkspaceNote[]>(KEY.notes, []),
      ]);
      // merge defaults so newly added providers appear
      const def = defaultSettings();
      const mergedProviders = def.providers.map(
        (dp) => s.providers.find((p) => p.id === dp.id) || dp
      );
      setSettingsState({ ...def, ...s, providers: mergedProviders });
      // sessions: migrate legacy chat into a default session if no sessions exist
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
      setTasks(t);
      setHabits(h);
      setMissions(m);
      setFinance(f);
      setStore(st.length ? st : SEED_STORE);
      setEconomy(rolloverIfNeeded(e));
      setMemory(mem);
      setModeState(md);
      setAiSkills(sk);
      setPfpUriState(pf);
      if (pokeRaw) setPokemon(pokeRaw);
      setWorldlineState(wlRaw ?? defaultWorldline());
      setNotes(notesRaw ?? []);
      setReady(true);
    })();
  }, []);

  // ---------- persistence ----------
  useEffect(() => { if (ready) saveJSON(KEY.settings, settings); }, [ready, settings]);
  // mirror current chat into the active session entry (and persist sessions)
  useEffect(() => {
    if (!ready) return;
    if (switchingRef.current) {
      switchingRef.current = false;
      return;
    }
    setSessions((prev) =>
      prev.map((sess) =>
        sess.id === currentSessionId
          ? {
              ...sess,
              chat: chat.slice(-200),
              lastMessageAt: chat.length ? chat[chat.length - 1].ts : sess.lastMessageAt,
            }
          : sess
      )
    );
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

  // Pokemon hunger/affection decay (every 10 minutes in memory)
  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => {
      setPokemon((p) => {
        if (!p || !p.unlocked) return p;
        const now = Date.now();
        const hoursSinceFed = (now - p.lastFedMs) / 3_600_000;
        const hoursSincePetted = (now - p.lastPettedMs) / 3_600_000;
        const newHunger = Math.max(0, Math.round(p.hunger - hoursSinceFed * 2));
        const newAffection = Math.max(0, Math.round(p.affection - hoursSincePetted * 1.5));
        const mood = computeMood(newHunger, newAffection, p.energy);
        return { ...p, hunger: newHunger, affection: newAffection, mood };
      });
    }, 10 * 60_000);
    return () => clearInterval(interval);
  }, [ready]);

  // ---------- helpers ----------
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

  const rememberNode = useCallback((kind: MemoryNode["kind"], text: string, refs?: string[]) => {
    setMemory((prev) => [...prev, { id: uid(), kind, text, ts: Date.now(), refs }]);
  }, []);

  const pushSystem = useCallback((content: string, meta?: ChatTurn["meta"]) => {
    setChat((prev) => [...prev, { id: uid(), role: "system", content, ts: Date.now(), meta }]);
  }, []);

  const abort = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    setStreaming(false);
    setVoiceLevel(0);
  }, []);

  const buildMessages = useCallback(
    (userText: string, extraSystem?: string) => {
      const recalled = recall(memory, userText, 6);
      const memoryBlock = summarizeRecall(recalled);
      const systemBlocks = [
        KURISU_SYSTEM_PROMPT,
        `Current cognitive mode: ${mode.toUpperCase()}.`,
        buildContextSnapshot({ tasks, habits, missions, finance, economy, aiSkills }),
        memoryBlock || "",
        extraSystem || "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const recent: ChatTurn[] = chat.filter((t) => t.role !== "system").slice(-12);
      return [
        { role: "system" as const, content: systemBlocks },
        ...recent.map((t) => ({
          role: t.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: t.content,
        })),
        { role: "user" as const, content: userText },
      ];
    },
    [memory, mode, economy, tasks, habits, missions, finance, aiSkills, chat]
  );

  const streamReply = useCallback(
    async (userText: string, extraSystem?: string, intent?: "speed" | "reason"): Promise<string> => {
      const id = uid();
      setChat((prev) => [
        ...prev,
        { id, role: "assistant", content: "", ts: Date.now(), pending: true },
      ]);
      setStreaming(true);
      setActiveProvider(null);
      setVoiceLevel(0.2);

      const messages = buildMessages(userText, extraSystem);
      let assembled = "";
      const handle = streamChat({
        settings,
        messages,
        intent,
        onProvider: (p) => setActiveProvider(p),
        onChunk: (delta) => {
          assembled += delta;
          // animate voice
          setVoiceLevel(0.4 + Math.random() * 0.6);
          setChat((prev) =>
            prev.map((m) => (m.id === id ? { ...m, content: assembled } : m))
          );
        },
      });
      abortRef.current = handle.abort;

      try {
        const { provider } = await handle.done;
        const { cleaned, actions } = parseActions(assembled);
        setChat((prev) =>
          prev.map((m) =>
            m.id === id
              ? { ...m, pending: false, provider, content: cleaned, actions: actions.length ? actions : undefined }
              : m
          )
        );
        rememberNode("conversation", `Desh: ${userText}\nKurisu: ${cleaned}`);
        return cleaned;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setChat((prev) =>
          prev.map((m) =>
            m.id === id
              ? {
                  ...m,
                  pending: false,
                  content:
                    assembled ||
                    `[AMADEUS link disrupted] ${msg}\n\nConfigure at least one provider in Settings.`,
                }
              : m
          )
        );
        return assembled;
      } finally {
        setStreaming(false);
        setActiveProvider(null);
        setVoiceLevel(0);
        abortRef.current = null;
      }
    },
    [settings, buildMessages, rememberNode]
  );

  const sendUser = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setChat((prev) => [...prev, { id: uid(), role: "user", content: trimmed, ts: Date.now() }]);
      // auto-name session from first user message
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== currentSessionId) return s;
          const hasUserAlready = s.chat.some((t) => t.role === "user");
          if (hasUserAlready || (s.title && s.title !== "New conversation" && s.title !== "Main")) return s;
          return { ...s, title: trimmed.slice(0, 40) + (trimmed.length > 40 ? "…" : "") };
        })
      );
      await streamReply(trimmed);
    },
    [streamReply, currentSessionId]
  );

  // ---------- session actions ----------
  const createSession = useCallback(() => {
    const ns = newSession("New conversation");
    setSessions((prev) => [ns, ...prev]);
    switchingRef.current = true;
    setCurrentSessionId(ns.id);
    setChat([]);
    return ns.id;
  }, []);

  const switchSession = useCallback(
    (id: string) => {
      if (id === currentSessionId) return;
      // snapshot current first
      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSessionId ? { ...s, chat: chat.slice(-200), lastMessageAt: Date.now() } : s
        )
      );
      const target = sessions.find((s) => s.id === id);
      if (!target) return;
      switchingRef.current = true;
      setCurrentSessionId(id);
      setChat(target.chat);
    },
    [currentSessionId, chat, sessions]
  );

  const renameSession = useCallback((id: string, title: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, title: title.trim() || s.title } : s)));
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const remaining = prev.filter((s) => s.id !== id);
        if (remaining.length === 0) {
          const ns = newSession("Main");
          switchingRef.current = true;
          setCurrentSessionId(ns.id);
          setChat([]);
          return [ns];
        }
        if (id === currentSessionId) {
          const next = remaining[0];
          switchingRef.current = true;
          setCurrentSessionId(next.id);
          setChat(next.chat);
        }
        return remaining;
      });
    },
    [currentSessionId]
  );

  const clearCurrentSession = useCallback(() => {
    setChat([]);
  }, []);

  // ---------- action handlers ----------
  const markActionExecuted = useCallback((turnId: string, actionId: string, result?: string) => {
    setChat((prev) =>
      prev.map((m) =>
        m.id === turnId && m.actions
          ? {
              ...m,
              actions: m.actions.map((a) =>
                a.id === actionId ? { ...a, status: "executed" as const, result } : a
              ),
            }
          : m
      )
    );
  }, []);

  const cancelAction = useCallback((turnId: string, actionId: string) => {
    setChat((prev) =>
      prev.map((m) =>
        m.id === turnId && m.actions
          ? {
              ...m,
              actions: m.actions.map((a) =>
                a.id === actionId ? { ...a, status: "cancelled" as const } : a
              ),
            }
          : m
      )
    );
  }, []);

  // ---------- tasks ----------
  const addTask = useCallback((t: Omit<Task, "id" | "createdAt" | "status">) => {
    const reward = t.reward || rewardForDifficulty(t.difficulty);
    const task: Task = {
      ...t,
      reward,
      id: uid(),
      createdAt: Date.now(),
      status: "open",
    };
    setTasks((prev) => [task, ...prev]);
    rememberNode("task", `New task: ${t.title}${t.notes ? " — " + t.notes : ""}`);
  }, [rememberNode]);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const failTask = useCallback((id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const penalty = -task.reward * economy.penaltyMultiplier;
    pushEconomy(penalty, `Failed: ${task.title}`, "penalty");
    setEconomy((prev) => ({ ...prev, penaltyMultiplier: prev.penaltyMultiplier + 1 }));
    updateTask(id, { status: "failed" });
    pushSystem(`Penalty applied: ${penalty} tokens. Multiplier now x${economy.penaltyMultiplier + 1}.`);
    rememberNode("task", `Failed task: ${task.title}. Penalty ${penalty}.`);
    // worldline shift on failure
    setWorldlineState((prev) => {
      const next = { ...prev, divergence: Math.max(0, prev.divergence - 0.005) };
      next.label = labelFromDivergence(next.divergence);
      return next;
    });
  }, [tasks, economy.penaltyMultiplier, pushEconomy, updateTask, pushSystem, rememberNode]);

  // ---------- pokemon ----------
  const feedPokemon = useCallback(() => {
    setPokemon((p) => {
      if (!p || !p.unlocked) return p;
      const now = Date.now();
      const newHunger = Math.min(100, p.hunger + 25);
      const mood = computeMood(newHunger, p.affection, p.energy);
      return { ...p, hunger: newHunger, lastFedMs: now, mood };
    });
  }, []);

  const petPokemon = useCallback(() => {
    setPokemon((p) => {
      if (!p || !p.unlocked) return p;
      const now = Date.now();
      const newAffection = Math.min(100, p.affection + 20);
      const mood = computeMood(p.hunger, newAffection, p.energy);
      return { ...p, affection: newAffection, totalPets: p.totalPets + 1, lastPettedMs: now, mood };
    });
  }, []);

  const unlockPokemon = useCallback((species: PokemonSpecies, nickname: string) => {
    const p = makePokemon(species, nickname);
    setPokemon(p);
    pushSystem(`Pokemon companion unlocked: ${nickname} the ${species}. El Psy Kongroo.`);
    rememberNode("task", `Desh unlocked Pokemon companion: ${nickname} (${species})`);
  }, [pushSystem, rememberNode]);

  const addPokemonXP = useCallback((amount: number) => {
    setPokemon((p) => {
      if (!p || !p.unlocked) return p;
      let newXp = p.xp + amount;
      let newLevel = p.level;
      let newXpToNext = p.xpToNext;
      while (newXp >= newXpToNext) {
        newXp -= newXpToNext;
        newLevel++;
        newXpToNext = xpToNext(newLevel);
      }
      const newStage = evolutionStageForLevel(newLevel);
      const missions = p.totalMissionsWitnessed + 1;
      return { ...p, xp: newXp, level: newLevel, xpToNext: newXpToNext, evolutionStage: newStage, totalMissionsWitnessed: missions };
    });
  }, []);

  // ---------- worldline ----------
  const shiftDivergence = useCallback((amount: number, reason?: string) => {
    setWorldlineState((prev) => {
      const next = Math.max(0, Math.min(1.5, prev.divergence + amount));
      const label = labelFromDivergence(next);
      const milestone = checkMilestone(prev.divergence, next);
      if (milestone) {
        // Push a system message with milestone - delayed to avoid closure issues
        setTimeout(() => pushSystem(`SERN READING STEINER: ${milestone}`), 100);
      }
      return { ...prev, divergence: next, label };
    });
  }, [pushSystem]);

  const setWorldlineWish = useCallback((wish: string) => {
    setWorldlineState((prev) => ({ ...prev, wish }));
  }, []);

  const completeOnboarding = useCallback(() => {
    setWorldlineState((prev) => ({ ...prev, onboarded: true }));
  }, []);

  // ---------- verification ----------
  const beginVerification = useCallback(
    async (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      updateTask(id, { status: "verifying" });
      pushSystem(`Verification initiated for "${task.title}". Stand by — generating questions.`);
      const prompt = VERIFICATION_PROMPT(task.title, task.notes || "");
      try {
        const text = await oneShot({
          settings,
          intent: "reason",
          messages: [
            { role: "system", content: KURISU_SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
        });
        const lines = text
          .split(/\n+/)
          .map((l) => l.replace(/^\s*\d+[\).\s-]+/, "").trim())
          .filter((l) => l.length > 4)
          .slice(0, 5);
        const questions = lines.length
          ? lines
          : [
              "Walk me through the first step you actually performed.",
              "What was the hardest part, and how did you handle it?",
              "What is one concrete artifact or output of this work?",
              "How long did it take, start to finish?",
              "What would you change if you did it again?",
            ];
        setVerification({
          taskId: id,
          taskTitle: task.title,
          questions,
          answers: [],
          startedAt: Date.now(),
          state: "questions",
        });
        // 30s grace timer narrative
        pushSystem(`Stage 1: ${questions.length} questions. Answer each precisely. The 30-second integrity buffer begins after your final answer.`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        pushSystem(`Verification aborted — provider error: ${msg}`);
        updateTask(id, { status: "open" });
      }
    },
    [tasks, settings, updateTask, pushSystem]
  );

  const cancelVerification = useCallback(() => {
    if (!verification) return;
    updateTask(verification.taskId, { status: "open" });
    setVerification(null);
    pushSystem("Verification cancelled.");
  }, [verification, updateTask, pushSystem]);

  const answerVerification = useCallback(
    async (answer: string) => {
      if (!verification) return;
      const next = [...verification.answers, answer];
      if (next.length < verification.questions.length) {
        setVerification({ ...verification, answers: next });
        return;
      }
      setVerification({ ...verification, answers: next, state: "judging" });
      pushSystem("All answers received. 30-second integrity buffer engaged. Judging...");

      // 30s perceived buffer (skip blocking but mark)
      await new Promise((r) => setTimeout(r, 1200));

      const qa = verification.questions.map((q, i) => ({ q, a: next[i] || "" }));
      const judgePrompt = VERIFICATION_JUDGE(verification.taskTitle, qa);
      let verdict: "pass" | "fail" = "fail";
      let comment = "Insufficient evidence.";
      try {
        const raw = await oneShot({
          settings,
          intent: "reason",
          messages: [
            { role: "system", content: KURISU_SYSTEM_PROMPT },
            { role: "user", content: judgePrompt },
          ],
        });
        const m = raw.match(/\{[\s\S]*\}/);
        if (m) {
          const j = JSON.parse(m[0]);
          if (j.verdict === "pass" || j.verdict === "fail") verdict = j.verdict;
          if (typeof j.comment === "string") comment = j.comment;
        }
      } catch (err: unknown) {
        comment = err instanceof Error ? err.message : "Judgment failed.";
      }

      const task = tasks.find((t) => t.id === verification.taskId);
      const taskTitle = verification.taskTitle;
      if (task && verdict === "pass") {
        pushEconomy(task.reward, `Reward: ${taskTitle}`, "reward");
        updateTask(task.id, { status: "completed" });
        rememberNode("task", `Completed & verified: ${taskTitle}. +${task.reward} tokens.`);
        // Fire-and-forget AI skill assessment
        (async () => {
          try {
            const existing = aiSkills.map((s) => ({ id: s.id, name: s.name, rank: s.rank, level: s.level }));
            const raw = await oneShot({
              settings,
              intent: "reason",
              messages: [
                { role: "system", content: KURISU_SYSTEM_PROMPT },
                { role: "user", content: SKILL_ASSESS_PROMPT(taskTitle, qa, existing) },
              ],
            });
            const parsed = parseAssessmentJson(raw);
            if (parsed && parsed.skills.length) {
              setAiSkills((cur) => {
                const { skills, awarded } = applyAssessment(cur, parsed, taskTitle);
                setLastSkillAward({ ts: Date.now(), comment: parsed.comment, awarded });
                pushSystem(
                  `Skill assessment: ${awarded.map((a) => `${a.name} ${a.rank} +${a.fragments}`).join(" · ")}${parsed.comment ? ` — ${parsed.comment}` : ""}`,
                  { kind: "system" }
                );
                rememberNode("task", `Skills earned from "${taskTitle}": ${awarded.map((a) => `${a.name}(${a.rank}+${a.fragments})`).join(", ")}`);
                return skills;
              });
            }
          } catch {
            // silent — skill grading is non-critical
          }
        })();
      } else if (task) {
        const penalty = -Math.ceil(task.reward * 0.5 * economy.penaltyMultiplier);
        pushEconomy(penalty, `Verification failed: ${taskTitle}`, "penalty");
        setEconomy((prev) => ({ ...prev, penaltyMultiplier: prev.penaltyMultiplier + 1 }));
        updateTask(task.id, { status: "failed" });
        rememberNode("task", `Verification FAILED: ${taskTitle}. ${penalty} tokens.`);
      }
      pushSystem(`Verdict: ${verdict.toUpperCase()}. ${comment}`);
      setVerification({ ...verification, answers: next, state: "done", verdict, comment });
      setTimeout(() => setVerification(null), 1500);
    },
    [verification, settings, tasks, economy.penaltyMultiplier, pushEconomy, updateTask, pushSystem, rememberNode]
  );

  // ---------- rich verification v3 ----------
  const cancelRichVerification = useCallback(() => {
    if (!richVerification) return;
    updateTask(richVerification.taskId, { status: "open" });
    setRichVerification(null);
    pushSystem("Verification cancelled. Task reset to open.");
  }, [richVerification, updateTask, pushSystem]);

  const beginRichVerification = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      updateTask(taskId, { status: "verifying" });
      setRichVerification({
        taskId, taskTitle: task.title, taskNotes: task.notes,
        questions: [], currentQuestion: 0, answers: [],
        totalPoints: 100, earnedPoints: 0,
        state: "analyzing", startedAt: Date.now(),
      });
      try {
        const raw = await oneShot({
          settings, intent: "reason",
          messages: [
            { role: "system", content: KURISU_SYSTEM_PROMPT },
            { role: "user", content: VERIFICATION_RICH_PROMPT(task.title, task.notes || "") },
          ],
        });
        const questions = parseRichVerificationJSON(raw);
        if (questions && questions.length >= 3) {
          const total = questions.reduce((a, q) => a + q.points, 0);
          setRichVerification((prev) => prev
            ? { ...prev, state: "questions", questions, totalPoints: total }
            : null
          );
        } else {
          // fallback to simple questions
          const fallback = [
            { type: "custom_answer" as const, id: "fb1", question: "Walk me through exactly what you did for this task.", rubric: "Must mention specific steps and output", minWords: 25, points: 34 },
            { type: "custom_answer" as const, id: "fb2", question: "What was the concrete output or artifact of this work?", rubric: "Must name a specific deliverable", minWords: 15, points: 33 },
            { type: "custom_answer" as const, id: "fb3", question: "What would you do differently next time?", rubric: "Must show genuine reflection", minWords: 10, points: 33 },
          ];
          const total = fallback.reduce((a, q) => a + q.points, 0);
          setRichVerification((prev) => prev
            ? { ...prev, state: "questions", questions: fallback, totalPoints: total }
            : null
          );
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        pushSystem(`Verification failed to generate: ${msg}. Task reset.`);
        updateTask(taskId, { status: "open" });
        setRichVerification(null);
      }
    },
    [tasks, settings, updateTask, pushSystem]
  );

  const answerRichQuestion = useCallback(
    async (answer: unknown, timeBonus = false) => {
      if (!richVerification || richVerification.state !== "questions") return;
      const { questions, currentQuestion, answers, earnedPoints } = richVerification;
      const q = questions[currentQuestion];
      if (!q) return;

      let pts = 0;
      if (q.type === "custom_answer") {
        // AI-graded: defer — give 0 now, compute after
        pts = 0;
      } else {
        pts = scoreQuestion(q, answer, timeBonus);
      }

      const newAnswer = { questionId: q.id, userAnswer: answer, pointsEarned: pts, maxPoints: q.points };
      const newAnswers = [...answers, newAnswer];
      const newEarned = earnedPoints + pts;
      const isLast = currentQuestion >= questions.length - 1;

      if (!isLast) {
        setRichVerification((prev) =>
          prev ? {
            ...prev, currentQuestion: currentQuestion + 1,
            answers: newAnswers, earnedPoints: newEarned,
          } : null
        );
        return;
      }

      // Last question — judge phase
      setRichVerification((prev) => prev ? { ...prev, state: "judging", answers: newAnswers } : null);

      // Grade any custom_answer questions with AI
      let finalEarned = newEarned;
      const openAnswers = questions
        .map((qqq, i) => ({ q: qqq, a: newAnswers[i] }))
        .filter(({ q: qqq }) => qqq.type === "custom_answer");

      for (const { q: qqq, a: ans } of openAnswers) {
        if (qqq.type !== "custom_answer") continue;
        try {
          const raw = await oneShot({
            settings, intent: "reason",
            messages: [
              { role: "system", content: KURISU_SYSTEM_PROMPT },
              { role: "user", content: CUSTOM_ANSWER_JUDGE(qqq.question, qqq.rubric, String(ans?.userAnswer ?? "")) },
            ],
          });
          const m = raw.match(/\{[\s\S]*\}/);
          if (m) {
            const j = JSON.parse(m[0]);
            const scored = Math.round((Number(j.score) || 0) / 100 * qqq.points);
            finalEarned += scored;
          }
        } catch { /* silent */ }
      }

      const task = tasks.find((t) => t.id === richVerification.taskId);
      const score = Math.round((finalEarned / richVerification.totalPoints) * 100);
      const verdict: "pass" | "fail" = score >= 60 ? "pass" : "fail";
      const comment = verdictMessage(score);

      if (task && verdict === "pass") {
        pushEconomy(task.reward, `Reward: ${task.title}`, "reward");
        updateTask(task.id, { status: "completed" });
        rememberNode("task", `Verified: ${task.title} — score ${score}%. +${task.reward}t`);
        // Divergence shift on pass
        const rank = rankFromDifficulty(task.difficulty);
        const shift = divergenceShiftForRank(rank);
        setWorldlineState((prev) => {
          const next = Math.min(1.5, prev.divergence + shift);
          return { ...prev, divergence: next, label: labelFromDivergence(next) };
        });
        // Pokemon XP
        addPokemonXP(task.reward / 2);
      } else if (task) {
        const penalty = -Math.ceil(task.reward * 0.5 * economy.penaltyMultiplier);
        pushEconomy(penalty, `Verification failed: ${task.title}`, "penalty");
        setEconomy((prev) => ({ ...prev, penaltyMultiplier: prev.penaltyMultiplier + 1 }));
        updateTask(task.id, { status: "failed" });
        rememberNode("task", `Verification FAILED: ${task.title}. Score ${score}%.`);
      }

      pushSystem(`Verification complete: ${score}% — ${verdict.toUpperCase()}. ${comment}`);
      setRichVerification((prev) => prev
        ? { ...prev, state: "done", verdict, score, comment, earnedPoints: finalEarned }
        : null
      );
      setTimeout(() => setRichVerification(null), 8000);
    },
    [richVerification, tasks, settings, economy.penaltyMultiplier, pushEconomy, updateTask, pushSystem, rememberNode, addPokemonXP]
  );

  // ---------- notes ----------
  const addNote = useCallback((n: Omit<WorkspaceNote, "id" | "createdAt" | "updatedAt">) => {
    const now = Date.now();
    setNotes((prev) => [{ ...n, id: uid(), createdAt: now, updatedAt: now }, ...prev]);
  }, []);
  const editNote = useCallback((id: string, patch: Partial<WorkspaceNote>) => {
    setNotes((prev) => prev.map((n) => n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n));
  }, []);
  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // ---------- habits ----------
  const addHabit = useCallback((h: Omit<Habit, "id" | "streak">) => {
    setHabits((prev) => [{ ...h, id: uid(), streak: 0 }, ...prev]);
    rememberNode("habit", `New habit: ${h.title} (${h.start}-${h.end})`);
  }, [rememberNode]);
  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  }, []);
  const removeHabit = useCallback((id: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  }, []);
  const toggleHabitToday = useCallback((id: string) => {
    const t = todayKey();
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        if (h.lastCompleted === t) {
          return { ...h, lastCompleted: undefined, streak: Math.max(0, h.streak - 1) };
        }
        pushEconomy(h.reward, `Habit: ${h.title}`, "reward");
        return { ...h, lastCompleted: t, streak: h.streak + 1 };
      })
    );
  }, [pushEconomy]);

  // ---------- missions ----------
  const addMission = useCallback((m: Omit<Mission, "id" | "createdAt">) => {
    setMissions((prev) => [{ ...m, id: uid(), createdAt: Date.now() }, ...prev]);
    rememberNode("goal", `New mission: ${m.title}`);
  }, [rememberNode]);
  const toggleMissionStep = useCallback((id: string, stepId: string) => {
    setMissions((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const steps = m.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
        const allDone = steps.every((s) => s.done);
        const wasAllDone = m.steps.every((s) => s.done);
        if (allDone && !wasAllDone) pushEconomy(m.reward, `Mission complete: ${m.title}`, "reward");
        return { ...m, steps };
      })
    );
  }, [pushEconomy]);
  const removeMission = useCallback((id: string) => {
    setMissions((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // ---------- finance ----------
  const addFinance = useCallback((e: Omit<FinanceEntry, "id" | "ts">) => {
    setFinance((prev) => [{ ...e, id: uid(), ts: Date.now() }, ...prev]);
    rememberNode("finance", `${e.kind === "income" ? "+" : "-"}${e.amount} ${e.currency} via ${e.source}${e.note ? " — " + e.note : ""}`);
  }, [rememberNode]);
  const removeFinance = useCallback((id: string) => {
    setFinance((prev) => prev.filter((e) => e.id !== id));
  }, []);

  // ---------- agent action auto-executor ----------
  const executeInternal = useCallback(
    (a: AgentAction): string => {
      switch (a.type) {
        case "create_task": {
          const diff = (a.difficulty || "medium") as Task["difficulty"];
          const dueAt = a.dueAt ? new Date(a.dueAt).getTime() : undefined;
          const reward = a.reward ?? rewardForDifficulty(diff);
          addTask({
            title: a.title,
            notes: a.notes,
            difficulty: diff,
            reward,
            dueAt: dueAt && !isNaN(dueAt) ? dueAt : undefined,
          });
          return `Task created (+${reward}t${dueAt ? ", due " + new Date(dueAt).toLocaleString() : ""})`;
        }
        case "create_quest": {
          const reward = a.reward ?? 50;
          addMission({
            title: a.title,
            description: a.description || "",
            steps: a.steps.map((s) => ({ id: uid(), title: s, done: false })),
            reward,
          });
          return `Quest created with ${a.steps.length} step${a.steps.length === 1 ? "" : "s"} (+${reward}t)`;
        }
        case "create_habit": {
          const reward = a.reward ?? 8;
          addHabit({
            title: a.title,
            start: a.start,
            end: a.end,
            color: a.color || "#e63946",
            weekdays: a.weekdays && a.weekdays.length ? a.weekdays : [0, 1, 2, 3, 4, 5, 6],
            reward,
            lastCompleted: undefined,
          });
          return `Habit added — ${a.start}–${a.end} (+${reward}t/day)`;
        }
        case "create_expense":
        case "create_income": {
          addFinance({
            amount: Math.abs(Number(a.amount) || 0),
            currency: a.currency || "INR",
            kind: a.type === "create_expense" ? "expense" : "income",
            source: a.source || "Manual",
            category: a.category,
            note: a.note,
          });
          return `Logged ${a.type === "create_expense" ? "expense" : "income"}: ${a.amount} ${a.currency || "INR"}`;
        }
        default:
          return "";
      }
    },
    [addTask, addMission, addHabit, addFinance]
  );

  // Effect: auto-execute pending internal actions whenever new ones land
  useEffect(() => {
    if (!ready) return;
    let mutated = false;
    const next = chat.map((turn) => {
      if (turn.role !== "assistant" || !turn.actions || !turn.actions.length) return turn;
      const newActions = turn.actions.map((pa) => {
        if (pa.status !== "pending") return pa;
        if (!isInternalAction(pa.action)) return pa;
        try {
          const result = executeInternal(pa.action);
          mutated = true;
          return { ...pa, status: "executed" as const, result };
        } catch (e: unknown) {
          mutated = true;
          return {
            ...pa,
            status: "failed" as const,
            result: e instanceof Error ? e.message : String(e),
          };
        }
      });
      return { ...turn, actions: newActions };
    });
    if (mutated) setChat(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, chat, executeInternal]);

  // ---------- store ----------
  const addStoreItem = useCallback((r: Omit<RewardItem, "id">) => {
    setStore((prev) => [...prev, { ...r, id: uid() }]);
  }, []);
  const removeStoreItem = useCallback((id: string) => {
    setStore((prev) => prev.filter((r) => r.id !== id));
  }, []);
  const redeem = useCallback((id: string): boolean => {
    const item = store.find((r) => r.id === id);
    if (!item) return false;
    if (economy.tokens < item.cost) return false;
    pushEconomy(-item.cost, `Redeemed: ${item.title}`, "spend");
    pushSystem(`Redeemed "${item.title}" for ${item.cost} tokens. Use the privilege wisely, Desh.`);
    return true;
  }, [store, economy.tokens, pushEconomy, pushSystem]);

  // ---------- proactive engine ----------
  const lastNudgeRef = useRef<number>(Date.now());
  const lastUserActivity = useRef<number>(Date.now());
  useEffect(() => {
    if (!ready) return;
    // refresh activity timestamp whenever the user actually sends something
    const lastUser = [...chat].reverse().find((m) => m.role === "user");
    if (lastUser) lastUserActivity.current = lastUser.ts;
  }, [ready, chat]);

  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(async () => {
      setEconomy((p) => rolloverIfNeeded(p));
      const now = Date.now();
      if (isStreaming) return;

      // Build current state context for an AI-driven nudge
      const overdue = tasks.filter((t) => t.status === "open" && t.dueAt && t.dueAt < now);
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      const dow = d.getDay();
      const t = todayKey();
      const inWindow = habits.find(
        (h) => h.weekdays.includes(dow) && h.start <= hh && hh < h.end && h.lastCompleted !== t
      );
      const idleMs = now - lastUserActivity.current;

      const shouldNudge =
        (overdue.length > 0 && now - lastNudgeRef.current > 4 * 60_000) ||
        (inWindow && now - lastNudgeRef.current > 5 * 60_000) ||
        (idleMs > 8 * 60_000 && now - lastNudgeRef.current > 8 * 60_000);

      if (!shouldNudge) return;

      const enabled = settings.providers.some(
        (p) => p.enabled && (p.apiKey || p.id === "ollama" || p.id === "custom")
      );
      if (!enabled) return;

      lastNudgeRef.current = now;
      const ctx = [
        `Mode: ${mode}.`,
        `Tokens: ${economy.tokens}, level ${economy.level}, penalty x${economy.penaltyMultiplier}.`,
        overdue.length > 0
          ? `Overdue tasks (${overdue.length}): ${overdue.slice(0, 3).map((x) => x.title).join(", ")}.`
          : "No overdue tasks.",
        inWindow ? `Habit window active: ${inWindow.title} (${inWindow.start}-${inWindow.end}).` : "",
        `Idle for ~${Math.round(idleMs / 60_000)} min.`,
      ]
        .filter(Boolean)
        .join(" ");

      try {
        const text = await oneShot({
          settings,
          intent: "speed",
          messages: [
            { role: "system", content: KURISU_SYSTEM_PROMPT },
            { role: "user", content: PROACTIVE_PROMPT(ctx) },
          ],
        });
        const cleaned = text.trim().replace(/^["']|["']$/g, "");
        if (cleaned && cleaned.toUpperCase() !== "SKIP" && cleaned.length < 400) {
          setChat((prev) => [
            ...prev,
            {
              id: uid(),
              role: "assistant",
              content: cleaned,
              ts: Date.now(),
              meta: { kind: "proactive" },
            },
          ]);
          rememberNode("conversation", `Kurisu (proactive): ${cleaned}`);
        }
      } catch {
        // silent
      }
    }, 60_000);
    return () => clearInterval(interval);
  }, [ready, isStreaming, tasks, habits, mode, economy, settings, rememberNode]);

  // ---------- scores ----------
  const scores = useMemo(() => {
    const total = tasks.length || 1;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const failed = tasks.filter((t) => t.status === "failed").length;
    const productivity = Math.round((completed / total) * 100);
    const discipline = Math.max(0, Math.round(100 - failed * 8 - (economy.penaltyMultiplier - 1) * 10));
    const habitConsistency = habits.length
      ? Math.round((habits.filter((h) => h.lastCompleted === todayKey()).length / habits.length) * 100)
      : 50;
    const focus = Math.round((discipline + habitConsistency) / 2);
    return { discipline, focus, productivity };
  }, [tasks, habits, economy.penaltyMultiplier]);

  const resetAiSkills = useCallback(() => {
    setAiSkills([]);
    setLastSkillAward(null);
    pushSystem("Skill ledger reset to zero. Start over, Desh — earn it from scratch.");
  }, [pushSystem]);

  const setPfpUri = useCallback((uri: string | null) => setPfpUriState(uri), []);

  const value: Ctx = {
    ready,
    settings, setSettings,
    mode, setMode,
    chat, sendUser, pushSystem, abort, isStreaming, activeProvider, voiceLevel,
    tasks, addTask, updateTask, removeTask, failTask,
    beginVerification, verification, answerVerification, cancelVerification,
    habits, addHabit, updateHabit, removeHabit, toggleHabitToday,
    missions, addMission, toggleMissionStep, removeMission,
    finance, addFinance, removeFinance,
    store, addStoreItem, removeStoreItem, redeem,
    economy, memory, scores,
    aiSkills, resetAiSkills, lastSkillAward,
    pfpUri, setPfpUri,
    sessions, currentSessionId, createSession, switchSession, renameSession, deleteSession, clearCurrentSession,
    markActionExecuted, cancelAction,
    // v3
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
