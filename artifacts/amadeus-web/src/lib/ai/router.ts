export type ProviderId = "groq" | "gemini" | "openrouter" | "portkey" | "custom" | "ollama";

export interface ProviderConfig {
  id: ProviderId;
  enabled: boolean;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  integration?: string;
}

export interface RouterSettings {
  providers: ProviderConfig[];
  order: ProviderId[];
  intent?: "speed" | "reason" | "auto";
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export const DEFAULT_MODELS: Record<ProviderId, string> = {
  groq: "llama-3.3-70b-versatile",
  gemini: "gemini-2.5-flash",
  openrouter: "deepseek/deepseek-r1:free",
  portkey: "gemini-2.5-flash-lite",
  custom: "gpt-4o-mini",
  ollama: "llama3.2",
};

export const FREE_MODEL_PRESETS: Record<ProviderId, string[]> = {
  groq: ["llama-3.3-70b-versatile","llama-3.1-8b-instant","qwen/qwen3-32b","moonshotai/kimi-k2-instruct-0905"],
  gemini: ["gemini-2.5-flash","gemini-2.5-flash-lite","gemini-2.0-flash","gemini-2.0-flash-lite"],
  openrouter: ["deepseek/deepseek-r1:free","deepseek/deepseek-chat-v3-0324:free","meta-llama/llama-3.3-70b-instruct:free","google/gemini-2.0-flash-exp:free","qwen/qwen3-235b-a22b:free"],
  portkey: ["gemini-2.5-flash-lite","gemini-2.5-flash","openai/gpt-oss-120b"],
  custom: [],
  ollama: ["llama3.2","qwen2.5","mistral","phi3"],
};

const STOP_SEQUENCES = ["\nDesh:","Desh:","\nKurisu:","Kurisu:","\nMe:","Me:","\nUser:","User:"];
const NET_STOPS = Array.from(new Set(STOP_SEQUENCES.map((s) => s.replace(/\n/g,"").trim()).filter(Boolean))).slice(0,4);
const MAX_TOKENS = 600;

export function defaultSettings(): RouterSettings {
  return {
    providers: [
      { id: "groq", enabled: false, model: DEFAULT_MODELS.groq },
      { id: "gemini", enabled: false, model: DEFAULT_MODELS.gemini },
      { id: "openrouter", enabled: false, model: DEFAULT_MODELS.openrouter },
      { id: "portkey", enabled: false, model: DEFAULT_MODELS.portkey, integration: "gemini" },
      { id: "custom", enabled: false, baseUrl: "", model: DEFAULT_MODELS.custom },
      { id: "ollama", enabled: false, baseUrl: "http://localhost:11434", model: DEFAULT_MODELS.ollama },
    ],
    order: ["groq","gemini","openrouter","portkey","custom","ollama"],
    intent: "auto",
  };
}

export interface StreamHandle {
  abort: () => void;
  done: Promise<{ provider: ProviderId; text: string }>;
}

export class RouterError extends Error {
  providerErrors: { provider: ProviderId; error: string }[];
  constructor(msg: string, providerErrors: { provider: ProviderId; error: string }[]) {
    super(msg);
    this.providerErrors = providerErrors;
  }
}

function pickOrder(s: RouterSettings, intent?: "speed" | "reason"): ProviderId[] {
  const enabled = new Set(s.providers.filter((p) => p.enabled && (p.apiKey || p.id === "ollama" || p.id === "custom")).map((p) => p.id));
  let order = s.order.filter((id) => enabled.has(id));
  const eff = intent ?? s.intent ?? "auto";
  if (eff === "speed") order = ["groq", ...order.filter((x) => x !== "groq")];
  else if (eff === "reason") order = ["gemini", ...order.filter((x) => x !== "gemini")];
  return order;
}

export function streamChat(opts: {
  settings: RouterSettings;
  messages: ChatMessage[];
  intent?: "speed" | "reason";
  onChunk: (delta: string) => void;
  onProvider?: (id: ProviderId) => void;
}): StreamHandle {
  const controller = new AbortController();
  const order = pickOrder(opts.settings, opts.intent);
  const providerErrors: { provider: ProviderId; error: string }[] = [];

  const done = (async (): Promise<{ provider: ProviderId; text: string }> => {
    if (order.length === 0) throw new RouterError("No AI provider configured. Add an API key in Settings.", []);
    for (const id of order) {
      const cfg = opts.settings.providers.find((p) => p.id === id)!;
      try {
        opts.onProvider?.(id);
        const text = await runProvider(cfg, opts.messages, controller.signal, opts.onChunk);
        return { provider: id, text };
      } catch (err: unknown) {
        if (controller.signal.aborted) throw err;
        providerErrors.push({ provider: id, error: err instanceof Error ? err.message : String(err) });
      }
    }
    throw new RouterError("All providers failed.", providerErrors);
  })();

  return { abort: () => controller.abort(), done };
}

function sanitize(s: string): string {
  let out = s;
  for (const stop of STOP_SEQUENCES) {
    const i = out.indexOf(stop);
    if (i >= 0) out = out.slice(0, i);
  }
  out = out.replace(/\*\([^*]*\)\*/g, "").replace(/\*[^*\n]{1,80}\*/g, "");
  return out;
}

function resolveChatEndpoint(baseRaw: string): string {
  const base = (baseRaw || "").trim().replace(/\/$/, "");
  if (!base) throw new Error("Custom endpoint not configured");
  if (/\/chat\/completions$/.test(base)) return base;
  if (/\/v\d+$/.test(base)) return base + "/chat/completions";
  return base + "/v1/chat/completions";
}

async function runProvider(cfg: ProviderConfig, messages: ChatMessage[], signal: AbortSignal, onChunk: (s: string) => void): Promise<string> {
  switch (cfg.id) {
    case "groq":
      return openAICompat({ url: "https://api.groq.com/openai/v1/chat/completions", apiKey: cfg.apiKey, model: cfg.model || DEFAULT_MODELS.groq, messages, signal, onChunk, sendStop: true });
    case "openrouter":
      return openAICompat({ url: "https://openrouter.ai/api/v1/chat/completions", apiKey: cfg.apiKey, model: cfg.model || DEFAULT_MODELS.openrouter, messages, signal, onChunk, extraHeaders: { "HTTP-Referer": "https://amadeus.app", "X-Title": "AMADEUS" }, sendStop: true });
    case "portkey": {
      const slug = (cfg.integration || "").trim().replace(/^@/, "");
      const rawModel = cfg.model || DEFAULT_MODELS.portkey;
      const model = rawModel.startsWith("@") ? rawModel : slug ? `@${slug}/${rawModel}` : rawModel;
      return openAICompat({ url: "https://api.portkey.ai/v1/chat/completions", apiKey: cfg.apiKey, model, messages, signal, onChunk, extraHeaders: cfg.apiKey ? { "x-portkey-api-key": cfg.apiKey } : {}, sendStop: false });
    }
    case "custom":
      return openAICompat({ url: resolveChatEndpoint(cfg.baseUrl || ""), apiKey: cfg.apiKey, model: cfg.model || DEFAULT_MODELS.custom, messages, signal, onChunk, sendStop: true });
    case "ollama": {
      const base = (cfg.baseUrl || "http://localhost:11434").replace(/\/$/, "");
      return ollamaChat({ url: `${base}/api/chat`, model: cfg.model || DEFAULT_MODELS.ollama, messages, signal, onChunk });
    }
    case "gemini":
      return geminiStream({ apiKey: cfg.apiKey || "", model: cfg.model || DEFAULT_MODELS.gemini, messages, signal, onChunk });
  }
}

async function openAICompat(opts: { url: string; apiKey?: string; model: string; messages: ChatMessage[]; signal: AbortSignal; onChunk: (s: string) => void; extraHeaders?: Record<string, string>; sendStop?: boolean; }): Promise<string> {
  if (!opts.apiKey) throw new Error("Missing API key");
  const body: Record<string, unknown> = { model: opts.model, stream: true, messages: opts.messages, temperature: 0.7, max_tokens: MAX_TOKENS };
  if (opts.sendStop) body.stop = NET_STOPS;
  const res = await fetch(opts.url, {
    method: "POST", signal: opts.signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.apiKey}`, ...(opts.extraHeaders || {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) { const t = await res.text().catch(() => ""); throw new Error(`HTTP ${res.status}: ${t.slice(0, 400)}`); }
  let assembled = ""; let stopped = false;
  await readSSE(res.body, (data) => {
    if (stopped || data === "[DONE]") return;
    try {
      const json = JSON.parse(data);
      const delta = json?.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta.length > 0) {
        assembled += delta;
        const cleaned = sanitize(assembled);
        if (cleaned.length < assembled.length) { stopped = true; return; }
        opts.onChunk(delta);
      }
    } catch {}
  });
  return sanitize(assembled);
}

async function ollamaChat(opts: { url: string; model: string; messages: ChatMessage[]; signal: AbortSignal; onChunk: (s: string) => void; }): Promise<string> {
  const res = await fetch(opts.url, {
    method: "POST", signal: opts.signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: opts.model, stream: true, messages: opts.messages, options: { num_predict: MAX_TOKENS, stop: NET_STOPS, temperature: 0.7 } }),
  });
  if (!res.ok || !res.body) { const t = await res.text().catch(() => ""); throw new Error(`HTTP ${res.status}: ${t.slice(0, 400)}`); }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = ""; let assembled = ""; let stopped = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim(); buf = buf.slice(idx + 1);
      if (!line || stopped) continue;
      try { const j = JSON.parse(line); const piece = j?.message?.content; if (typeof piece === "string" && piece.length) { assembled += piece; const cleaned = sanitize(assembled); if (cleaned.length < assembled.length) { stopped = true; continue; } opts.onChunk(piece); } } catch {}
    }
  }
  return sanitize(assembled);
}

async function geminiStream(opts: { apiKey: string; model: string; messages: ChatMessage[]; signal: AbortSignal; onChunk: (s: string) => void; }): Promise<string> {
  if (!opts.apiKey) throw new Error("Missing API key");
  const sys = opts.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = opts.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:streamGenerateContent?alt=sse&key=${opts.apiKey}`;
  const res = await fetch(url, {
    method: "POST", signal: opts.signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents, systemInstruction: sys ? { parts: [{ text: sys }] } : undefined, generationConfig: { temperature: 0.7, maxOutputTokens: MAX_TOKENS, stopSequences: NET_STOPS } }),
  });
  if (!res.ok || !res.body) { const t = await res.text().catch(() => ""); throw new Error(`HTTP ${res.status}: ${t.slice(0, 400)}`); }
  let assembled = ""; let stopped = false;
  await readSSE(res.body, (data) => {
    if (stopped) return;
    try {
      const j = JSON.parse(data);
      const parts = j?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts)) { for (const p of parts) { if (typeof p?.text === "string" && p.text.length) { assembled += p.text; const cleaned = sanitize(assembled); if (cleaned.length < assembled.length) { stopped = true; return; } opts.onChunk(p.text); } } }
    } catch {}
  });
  return sanitize(assembled);
}

async function readSSE(body: ReadableStream<Uint8Array>, onData: (d: string) => void): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const rawLine = buf.slice(0, nl); buf = buf.slice(nl + 1);
      const line = rawLine.replace(/\r$/, "");
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data) continue;
      onData(data);
    }
  }
}

export async function oneShot(opts: { settings: RouterSettings; messages: ChatMessage[]; intent?: "speed" | "reason"; }): Promise<string> {
  let full = "";
  const h = streamChat({ settings: opts.settings, messages: opts.messages, intent: opts.intent, onChunk: (d) => { full += d; } });
  await h.done;
  return sanitize(full);
}

function sanitize2(s: string): string { return sanitize(s); }
export { sanitize2 as sanitize };
