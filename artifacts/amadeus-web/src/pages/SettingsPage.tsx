import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { FREE_MODEL_PRESETS, type ProviderId } from "@/lib/ai/router";
import { Eye, EyeOff, Save, RefreshCw, Cpu, Globe, Zap } from "lucide-react";

const PROVIDER_INFO: Record<ProviderId, { name: string; color: string; needsKey: boolean; hasBase: boolean; hasIntegration: boolean; keyLabel: string; link?: string }> = {
  groq: { name: "Groq", color: "#f59e0b", needsKey: true, hasBase: false, hasIntegration: false, keyLabel: "API Key", link: "https://console.groq.com" },
  gemini: { name: "Gemini", color: "#4285f4", needsKey: true, hasBase: false, hasIntegration: false, keyLabel: "API Key", link: "https://aistudio.google.com/app/apikey" },
  openrouter: { name: "OpenRouter", color: "#6366f1", needsKey: true, hasBase: false, hasIntegration: false, keyLabel: "API Key", link: "https://openrouter.ai/keys" },
  portkey: { name: "Portkey", color: "#10b981", needsKey: true, hasBase: false, hasIntegration: true, keyLabel: "API Key", link: "https://portkey.ai" },
  custom: { name: "Custom OpenAI", color: "#6b7280", needsKey: false, hasBase: true, hasIntegration: false, keyLabel: "API Key (optional)" },
  ollama: { name: "Ollama (Local)", color: "#a78bfa", needsKey: false, hasBase: true, hasIntegration: false, keyLabel: "" },
};

export function SettingsPage() {
  const { settings, setSettings, mode, setMode, economy, resetAiSkills } = useAmadeus();
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);

  const updateProvider = (id: ProviderId, patch: Partial<(typeof settings.providers)[0]>) => {
    setSettings({ ...settings, providers: settings.providers.map((p) => p.id === id ? { ...p, ...patch } : p) });
  };

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div className="overflow-y-auto h-full px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-lg">Settings</h1>
        <button onClick={save} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${saved ? "bg-green-700/30 text-green-400" : "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"}`}>
          <Save size={14} /> {saved ? "Saved!" : "Save"}
        </button>
      </div>

      {/* Mode */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        <div className="text-sm font-semibold mb-3">Cognitive Mode</div>
        <div className="grid grid-cols-3 gap-1">
          {(["idle","focus","deepwork","recovery","punishment","sern"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`py-2 rounded-lg text-xs transition-colors ${mode === m ? "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.3)]" : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"}`}>
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* AI Providers */}
      <div className="space-y-3">
        <div className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">AI Providers</div>
        {settings.providers.map((provider) => {
          const info = PROVIDER_INFO[provider.id];
          const presets = FREE_MODEL_PRESETS[provider.id];
          const showKey = showKeys[provider.id];
          return (
            <div key={provider.id} className={`p-4 rounded-xl bg-[hsl(var(--card))] border transition-colors ${provider.enabled ? "border-[hsl(var(--border))]" : "border-[hsl(var(--border)/0.5)] opacity-70"}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: info.color }} />
                  <span className="font-medium text-sm">{info.name}</span>
                  {provider.enabled && <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-900/40 text-green-400 border border-green-800/30">Active</span>}
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={provider.enabled}
                    onChange={(e) => updateProvider(provider.id, { enabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[hsl(var(--muted))] peer-checked:bg-[hsl(var(--primary)/0.6)] rounded-full transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                </label>
              </div>

              {info.needsKey && (
                <div className="mb-2">
                  <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1 flex items-center justify-between">
                    <span>{info.keyLabel}</span>
                    {info.link && <a href={info.link} target="_blank" rel="noopener" className="text-[hsl(var(--primary))] hover:underline flex items-center gap-0.5"><Globe size={10} /> Get key</a>}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type={showKey ? "text" : "password"}
                      value={provider.apiKey || ""}
                      onChange={(e) => updateProvider(provider.id, { apiKey: e.target.value })}
                      placeholder="sk-..."
                      className="flex-1 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
                    />
                    <button onClick={() => setShowKeys((v) => ({ ...v, [provider.id]: !showKey }))} className="p-2 bg-[hsl(var(--muted))] rounded-lg text-[hsl(var(--muted-foreground))]">
                      {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
              )}

              {info.hasBase && (
                <div className="mb-2">
                  <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Base URL</div>
                  <input
                    value={provider.baseUrl || ""}
                    onChange={(e) => updateProvider(provider.id, { baseUrl: e.target.value })}
                    placeholder={provider.id === "ollama" ? "http://localhost:11434" : "https://api.example.com"}
                    className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm font-mono focus:outline-none"
                  />
                </div>
              )}

              {info.hasIntegration && (
                <div className="mb-2">
                  <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Integration slug (e.g. gemini)</div>
                  <input
                    value={provider.integration || ""}
                    onChange={(e) => updateProvider(provider.id, { integration: e.target.value })}
                    placeholder="gemini"
                    className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm font-mono focus:outline-none"
                  />
                </div>
              )}

              {/* Model select */}
              <div>
                <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Model</div>
                {presets.length > 0 ? (
                  <select
                    value={provider.model || ""}
                    onChange={(e) => updateProvider(provider.id, { model: e.target.value })}
                    className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    {presets.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                ) : (
                  <input
                    value={provider.model || ""}
                    onChange={(e) => updateProvider(provider.id, { model: e.target.value })}
                    placeholder="model name"
                    className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm font-mono focus:outline-none"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Economy */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        <div className="text-sm font-semibold mb-3">System Info</div>
        <div className="space-y-1 text-xs text-[hsl(var(--muted-foreground))] font-mono">
          <div className="flex justify-between"><span>Tokens</span><span className="text-amber-400">{economy.tokens}</span></div>
          <div className="flex justify-between"><span>Level</span><span className="text-[hsl(var(--primary))]">{economy.level}</span></div>
          <div className="flex justify-between"><span>XP</span><span>{economy.xp}</span></div>
          <div className="flex justify-between"><span>Penalty mult.</span><span className={economy.penaltyMultiplier > 1 ? "text-red-400" : ""}>{economy.penaltyMultiplier}×</span></div>
        </div>
      </div>

      {/* Danger */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-red-900/30">
        <div className="text-sm font-semibold mb-3 text-red-400">Danger Zone</div>
        <button onClick={resetAiSkills} className="w-full py-2 rounded-lg bg-red-950/40 text-red-400 border border-red-900/40 text-sm hover:bg-red-900/30 flex items-center justify-center gap-2">
          <RefreshCw size={14} /> Reset Skill Ledger
        </button>
      </div>
    </div>
  );
}
