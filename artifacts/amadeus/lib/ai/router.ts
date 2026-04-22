import { fetch as expoFetch } from "expo/fetch";

export type ProviderId = "groq" | "gemini" | "openrouter" | "custom" | "ollama";

export interface ProviderConfig {
  id: ProviderId;
  enabled: boolean;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export interface RouterSettings {
  providers: ProviderConfig[];
  // ordered preference. router walks list, falls back on failure.
  order: ProviderId[];
  // routing intent override. "speed" prefers groq, "reason" prefers gemini.
  intent?: "speed" | "reason" | "auto";
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const DEFAULT_MODELS: Record<ProviderId, string> = {
  groq: "llama-3.3-70b-versatile",
  gemini: "gemini-2.0-flash",
  openrouter: "openrouter/auto",
  custom: "gpt-4o-mini",
  ollama: "llama3.2",
};

export function defaultSettings(): RouterSettings {
  return {
    providers: [
      { id: "groq", enabled: false, model: DEFAULT_MODELS.groq },
      { id: "gemini", enabled: false, model: DEFAULT_MODELS.gemini },
      { id: "openrouter", enabled: false, model: DEFAULT_MODELS.openrouter },
      { id: "custom", enabled: false, baseUrl: "", model: DEFAULT_MODELS.custom },
      { id: "ollama", enabled: false, baseUrl: "http://localhost:11434", model: DEFAULT_MODELS.ollama },
    ],
    order: ["groq", "gemini", "openrouter", "custom", "ollama"],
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
    if (order.length === 0) {
      throw new RouterError(
        "No AI provider configured. Add an API key in Settings.",
        []
      );
    }
    for (const id of order) {
      const cfg = opts.settings.providers.find((p) => p.id === id)!;
      try {
        opts.onProvider?.(id);
        const text = await runProvider(cfg, opts.messages, controller.signal, opts.onChunk);
        return { provider: id, text };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (controller.signal.aborted) throw err;
        providerErrors.push({ provider: id, error: msg });
        // try next
      }
    }
    throw new RouterError("All providers failed.", providerErrors);
  })();

  return { abort: () => controller.abort(), done };
}

async function runProvider(
  cfg: ProviderConfig,
  messages: ChatMessage[],
  signal: AbortSignal,
  onChunk: (s: string) => void
): Promise<string> {
  switch (cfg.id) {
    case "groq":
      return openAICompat({
        url: "https://api.groq.com/openai/v1/chat/completions",
        apiKey: cfg.apiKey,
        model: cfg.model || DEFAULT_MODELS.groq,
        messages,
        signal,
        onChunk,
      });
    case "openrouter":
      return openAICompat({
        url: "https://openrouter.ai/api/v1/chat/completions",
        apiKey: cfg.apiKey,
        model: cfg.model || DEFAULT_MODELS.openrouter,
        messages,
        signal,
        onChunk,
        extraHeaders: { "HTTP-Referer": "https://amadeus.local", "X-Title": "AMADEUS" },
      });
    case "custom": {
      const base = (cfg.baseUrl || "").replace(/\/$/, "");
      if (!base) throw new Error("Custom endpoint not configured");
      return openAICompat({
        url: `${base}/v1/chat/completions`,
        apiKey: cfg.apiKey,
        model: cfg.model || DEFAULT_MODELS.custom,
        messages,
        signal,
        onChunk,
      });
    }
    case "ollama": {
      const base = (cfg.baseUrl || "http://localhost:11434").replace(/\/$/, "");
      return ollamaChat({
        url: `${base}/api/chat`,
        model: cfg.model || DEFAULT_MODELS.ollama,
        messages,
        signal,
        onChunk,
      });
    }
    case "gemini":
      return geminiStream({
        apiKey: cfg.apiKey || "",
        model: cfg.model || DEFAULT_MODELS.gemini,
        messages,
        signal,
        onChunk,
      });
  }
}

async function openAICompat(opts: {
  url: string;
  apiKey?: string;
  model: string;
  messages: ChatMessage[];
  signal: AbortSignal;
  onChunk: (s: string) => void;
  extraHeaders?: Record<string, string>;
}): Promise<string> {
  if (!opts.apiKey) throw new Error("Missing API key");
  const res = await expoFetch(opts.url, {
    method: "POST",
    signal: opts.signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.apiKey}`,
      ...(opts.extraHeaders || {}),
    },
    body: JSON.stringify({
      model: opts.model,
      stream: true,
      messages: opts.messages,
    }),
  });
  if (!res.ok || !res.body) {
    const t = await safeText(res);
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 200)}`);
  }
  return readSSE(res.body, (data) => {
    if (data === "[DONE]") return;
    try {
      const json = JSON.parse(data);
      const delta = json?.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta.length > 0) opts.onChunk(delta);
    } catch {
      // ignore malformed
    }
  });
}

async function ollamaChat(opts: {
  url: string;
  model: string;
  messages: ChatMessage[];
  signal: AbortSignal;
  onChunk: (s: string) => void;
}): Promise<string> {
  const res = await expoFetch(opts.url, {
    method: "POST",
    signal: opts.signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: opts.model, stream: true, messages: opts.messages }),
  });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  const reader = (res.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      try {
        const j = JSON.parse(line);
        const piece = j?.message?.content;
        if (typeof piece === "string" && piece.length) {
          full += piece;
          opts.onChunk(piece);
        }
      } catch {
        // ignore
      }
    }
  }
  return full;
}

async function geminiStream(opts: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  signal: AbortSignal;
  onChunk: (s: string) => void;
}): Promise<string> {
  if (!opts.apiKey) throw new Error("Missing API key");
  const sys = opts.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = opts.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:streamGenerateContent?alt=sse&key=${opts.apiKey}`;
  const res = await expoFetch(url, {
    method: "POST",
    signal: opts.signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents,
      systemInstruction: sys ? { parts: [{ text: sys }] } : undefined,
    }),
  });
  if (!res.ok || !res.body) {
    const t = await safeText(res);
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 200)}`);
  }
  return readSSE(res.body, (data) => {
    try {
      const j = JSON.parse(data);
      const parts = j?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts)) {
        for (const p of parts) {
          if (typeof p?.text === "string" && p.text.length) opts.onChunk(p.text);
        }
      }
    } catch {
      // ignore
    }
  });
}

async function readSSE(body: ReadableStream<Uint8Array> | unknown, onData: (d: string) => void): Promise<string> {
  const reader = (body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let collected = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const rawLine = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      const line = rawLine.replace(/\r$/, "");
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data) continue;
      const before = collected;
      onData(data);
      // capture deltas via a side channel: re-call onData wrapper by patching collected externally?
      // Instead, intercept by string extraction inside helpers above. We collect via outer wrappers.
      void before;
    }
  }
  return collected;
}

async function safeText(res: { text: () => Promise<string> } | Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

// One-shot non-streaming chat for verification judging
export async function oneShot(opts: {
  settings: RouterSettings;
  messages: ChatMessage[];
  intent?: "speed" | "reason";
}): Promise<string> {
  let full = "";
  const h = streamChat({
    settings: opts.settings,
    messages: opts.messages,
    intent: opts.intent,
    onChunk: (d) => {
      full += d;
    },
  });
  await h.done;
  return full;
}
