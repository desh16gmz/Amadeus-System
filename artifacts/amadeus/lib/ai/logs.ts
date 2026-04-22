import AsyncStorage from "@react-native-async-storage/async-storage";

export type LogLevel = "info" | "success" | "warn" | "error";

export interface LogEntry {
  id: string;
  ts: number;
  level: LogLevel;
  provider?: string;
  model?: string;
  message: string;
  detail?: string;
  explain?: string;
  status?: number;
  durationMs?: number;
}

const KEY = "amadeus.logs.v1";
const MAX = 400;

let entries: LogEntry[] = [];
let loaded = false;
const subs = new Set<(e: LogEntry[]) => void>();

async function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) entries = JSON.parse(raw);
  } catch {
    // ignore
  }
  emit();
}

function emit() {
  for (const s of subs) s(entries);
}

function persist() {
  AsyncStorage.setItem(KEY, JSON.stringify(entries.slice(-MAX))).catch(() => {});
}

export function subscribeLogs(cb: (e: LogEntry[]) => void): () => void {
  subs.add(cb);
  ensureLoaded().then(() => cb(entries));
  return () => {
    subs.delete(cb);
  };
}

export function getLogs(): LogEntry[] {
  return entries;
}

export function clearLogs() {
  entries = [];
  persist();
  emit();
}

export function pushLog(e: Omit<LogEntry, "id" | "ts"> & { ts?: number }) {
  ensureLoaded();
  const entry: LogEntry = {
    id: Math.random().toString(36).slice(2, 10),
    ts: e.ts ?? Date.now(),
    ...e,
  };
  if (!entry.explain) entry.explain = explainError(entry);
  entries = [...entries.slice(-(MAX - 1)), entry];
  persist();
  emit();
  return entry;
}

export function explainError(e: { message: string; detail?: string; status?: number; provider?: string }): string | undefined {
  const blob = `${e.message || ""} ${e.detail || ""}`.toLowerCase();
  const code = e.status;
  if (code === 401 || /unauthorized|invalid api key|invalid_api_key|missing api key/.test(blob))
    return "Authentication failed. The API key is missing, wrong, or revoked. Open Providers and paste a fresh key.";
  if (code === 402 || /payment required|insufficient_quota|quota|credits|billing/.test(blob))
    return "Out of credits or quota for this key. Top up the provider account, or fall back to another provider.";
  if (code === 403 || /forbidden|not allowed|permission/.test(blob))
    return "Key is valid but blocked from this model. Likely the model isn't enabled on your tier or region.";
  if (code === 404 || /not found|does not exist|no such|invalid model|model_not_found/.test(blob))
    return "Model or endpoint not found. The model ID is wrong, or the base URL is malformed (e.g. /v1/chat/completions appended twice).";
  if (code === 422 || /unprocessable|invalid request|invalid_request_error/.test(blob))
    return "Request shape rejected. Usually the model name doesn't match the provider's required format.";
  if (code === 429 || /rate.?limit|too many requests|rpm|tpm|quota exceeded/.test(blob))
    return "Rate limit hit. Slow down, switch provider, or wait. Free tiers reset every minute or hour.";
  if (code === 500 || code === 502 || code === 503 || code === 504 || /internal.*error|gateway|unavailable|temporarily/.test(blob))
    return "Provider is down or overloaded. Routing will fall through to the next provider.";
  if (/abort|cancel/.test(blob)) return "Request was cancelled.";
  if (/network request failed|fetch failed|network error|enotfound|econnrefused|timeout/.test(blob))
    return "Network couldn't reach the provider. Check your internet, VPN, or the base URL.";
  if (/cors/.test(blob)) return "CORS blocked the call. Use a server-side proxy or run on device, not web preview.";
  if (/integration|virtual key|portkey/.test(blob))
    return "Portkey integration slug is wrong. Model must be in @<integration>/<model> form, e.g. @gemini/gemini-2.5-flash-lite.";
  if (/no provider|no ai provider/.test(blob))
    return "No provider is enabled. Open Providers and toggle at least one with a valid key.";
  return undefined;
}
