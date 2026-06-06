import { useState, useEffect, useRef } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { Play, Pause, RotateCcw, Timer } from "lucide-react";

const MODES = [
  { label: "Focus", minutes: 25, color: "#e63946" },
  { label: "Short Break", minutes: 5, color: "#4ade80" },
  { label: "Long Break", minutes: 15, color: "#60a5fa" },
];

export function TimerPage() {
  const { tasks, pushSystem, addPokemonXP, shiftDivergence } = useAmadeus();
  const [modeIdx, setModeIdx] = useState(0);
  const [customMin, setCustomMin] = useState(25);
  const [useCustom, setUseCustom] = useState(false);
  const mode = MODES[modeIdx];
  const totalSec = useCustom ? customMin * 60 : mode.minutes * 60;
  const [remaining, setRemaining] = useState(totalSec);
  const [running, setRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    setRemaining(totalSec);
    setRunning(false);
    completedRef.current = false;
  }, [modeIdx, useCustom, customMin, totalSec]);

  useEffect(() => {
    if (running) {
      startedRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(intervalRef.current!);
            setRunning(false);
            if (!completedRef.current) {
              completedRef.current = true;
              onComplete();
            }
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  function onComplete() {
    const task = tasks.find((t) => t.id === linkedTaskId && t.status === "open");
    const label = mode.label;
    pushSystem(`${label} timer complete! ${task ? `Linked to: ${task.title}` : ""}`);
    if (label === "Focus") {
      addPokemonXP(10);
      shiftDivergence(0.001, "focus session");
    }
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const pct = totalSec > 0 ? ((totalSec - remaining) / totalSec) : 0;
  const r = 90;
  const circ = 2 * Math.PI * r;
  const filled = circ * pct;

  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4">
      <h1 className="font-bold text-lg mb-4">Timer</h1>

      {/* Mode selector */}
      <div className="flex gap-2 mb-6">
        {MODES.map((m, i) => (
          <button
            key={i}
            onClick={() => { setModeIdx(i); setUseCustom(false); }}
            className={`flex-1 py-2 rounded-lg text-xs transition-colors ${modeIdx === i && !useCustom ? "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.3)]" : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"}`}
          >
            {m.label}
          </button>
        ))}
        <button
          onClick={() => setUseCustom(true)}
          className={`flex-1 py-2 rounded-lg text-xs transition-colors ${useCustom ? "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.3)]" : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"}`}
        >
          Custom
        </button>
      </div>

      {useCustom && (
        <div className="mb-4 flex items-center gap-3">
          <input
            type="number"
            value={customMin}
            min={1}
            max={180}
            onChange={(e) => setCustomMin(Number(e.target.value))}
            className="w-24 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none"
          />
          <span className="text-sm text-[hsl(var(--muted-foreground))]">minutes</span>
        </div>
      )}

      {/* Circle timer */}
      <div className="flex justify-center mb-6">
        <div className="relative">
          <svg width={220} height={220} viewBox="0 0 220 220">
            <circle cx={110} cy={110} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={12} />
            <circle
              cx={110} cy={110} r={r} fill="none"
              stroke={mode.color}
              strokeWidth={12}
              strokeDasharray={`${filled} ${circ}`}
              strokeLinecap="round"
              transform="rotate(-90 110 110)"
              style={{ transition: "stroke-dasharray 0.5s linear", filter: `drop-shadow(0 0 8px ${mode.color}80)` }}
            />
            <text x={110} y={100} textAnchor="middle" fill="white" fontSize={36} fontWeight="bold" fontFamily="monospace">{mm}:{ss}</text>
            <text x={110} y={128} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize={13}>{useCustom ? "Custom" : mode.label}</text>
          </svg>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-4 mb-6">
        <button
          onClick={() => { setRemaining(totalSec); setRunning(false); completedRef.current = false; }}
          className="p-3 rounded-full bg-[hsl(var(--muted))] hover:bg-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]"
        >
          <RotateCcw size={20} />
        </button>
        <button
          onClick={() => setRunning((v) => !v)}
          className="p-4 rounded-full text-white transition-colors"
          style={{ backgroundColor: mode.color }}
        >
          {running ? <Pause size={24} /> : <Play size={24} />}
        </button>
      </div>

      {/* Task link */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        <div className="text-sm font-semibold mb-2 flex items-center gap-2">
          <Timer size={14} /> Link to Task
        </div>
        <select
          value={linkedTaskId || ""}
          onChange={(e) => setLinkedTaskId(e.target.value || null)}
          className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none"
        >
          <option value="">None</option>
          {tasks.filter((t) => t.status === "open").map((t) => (
            <option key={t.id} value={t.id}>{t.title}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
