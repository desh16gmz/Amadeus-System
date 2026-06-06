import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { todayKey } from "@/lib/economy";
import { Plus, Trash2, Check } from "lucide-react";
import type { Habit } from "@/lib/types";

const RING_CONFIG = [
  { r: 58, w: 14, label: "Sleep", color: "#60a5fa" },
  { r: 78, w: 14, label: "Work", color: "#f59e0b" },
  { r: 98, w: 14, label: "Health", color: "#4ade80" },
  { r: 118, w: 14, label: "Personal", color: "#c084fc" },
  { r: 138, w: 14, label: "Custom", color: "#e63946" },
];

const CX = 170, CY = 170, R = 2 * Math.PI;

function arcPath(r: number, pct: number) {
  const circumference = R * r;
  return circumference * Math.min(1, pct);
}

export function TimelinePage() {
  const { habits, addHabit, removeHabit, toggleHabitToday } = useAmadeus();
  const [showAdd, setShowAdd] = useState(false);
  const today = todayKey();
  const form_default = { title: "", start: "08:00", end: "09:00", color: "#4ade80", weekdays: [1,2,3,4,5] as number[], reward: 10 };
  const [form, setForm] = useState(form_default);

  // Group habits into rings by order (up to 5 per ring)
  const rings = RING_CONFIG.map((rc, idx) => ({
    ...rc,
    habits: habits.filter((_, i) => i % 5 === idx),
  }));

  // Compute ring fill percent
  function ringPct(ringHabits: Habit[]) {
    if (!ringHabits.length) return 0;
    const done = ringHabits.filter((h) => h.lastCompleted === today).length;
    return done / ringHabits.length;
  }

  const submit = () => {
    if (!form.title.trim()) return;
    addHabit({ title: form.title.trim(), start: form.start, end: form.end, color: form.color, weekdays: form.weekdays, reward: form.reward });
    setForm(form_default);
    setShowAdd(false);
  };

  const toggleDay = (d: number) => {
    setForm((f) => ({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] }));
  };

  const doneCount = habits.filter((h) => h.lastCompleted === today).length;

  return (
    <div className="overflow-y-auto h-full px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-bold text-lg">Timeline</h1>
          <div className="text-xs text-[hsl(var(--muted-foreground))]">{doneCount}/{habits.length} habits done today</div>
        </div>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm hover:opacity-90">
          <Plus size={16} /> New
        </button>
      </div>

      {/* SVG Ring Clock */}
      <div className="flex justify-center mb-6">
        <svg width={340} height={340} viewBox="0 0 340 340">
          {rings.map((ring) => {
            const pct = ringPct(ring.habits);
            const circ = R * ring.r;
            const filled = arcPath(ring.r, pct);
            return (
              <g key={ring.r}>
                {/* Background ring */}
                <circle cx={CX} cy={CY} r={ring.r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={ring.w} />
                {/* Filled arc */}
                <circle
                  cx={CX} cy={CY} r={ring.r} fill="none"
                  stroke={ring.color}
                  strokeWidth={ring.w}
                  strokeDasharray={`${filled} ${circ}`}
                  strokeDashoffset={circ / 4}
                  strokeLinecap="round"
                  style={{ filter: `drop-shadow(0 0 4px ${ring.color}66)`, transition: "stroke-dasharray 0.8s ease" }}
                  transform={`rotate(-90 ${CX} ${CY})`}
                />
              </g>
            );
          })}
          {/* Center text */}
          <text x={CX} y={CY - 10} textAnchor="middle" fill="white" fontSize={28} fontWeight="bold" fontFamily="monospace">
            {doneCount}
          </text>
          <text x={CX} y={CY + 14} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize={12}>
            / {habits.length} habits
          </text>
          {/* Ring labels */}
          {rings.map((ring) => (
            <text key={ring.r + "lbl"} x={CX + ring.r + ring.w / 2 + 4} y={CY + 4} fill={ring.color} fontSize={9} opacity={0.7}>{ring.label}</text>
          ))}
        </svg>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="mb-4 p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-sm font-semibold mb-3">New Habit</div>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Habit name" className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-[hsl(var(--primary)/0.5)]" />
          <div className="flex gap-2 mb-2">
            <div className="flex-1">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Start</div>
              <input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none" />
            </div>
            <div className="flex-1">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">End</div>
              <input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none" />
            </div>
          </div>
          <div className="flex gap-1 mb-3">
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d, i) => (
              <button key={i} onClick={() => toggleDay(i)} className={`flex-1 py-1 rounded text-xs ${form.weekdays.includes(i) ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]" : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"}`}>{d}</button>
            ))}
          </div>
          <div className="flex items-center gap-2 mb-3">
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Reward</div>
            <input type="number" value={form.reward} onChange={(e) => setForm({ ...form, reward: Number(e.target.value) })} className="w-20 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-2 py-1 text-sm focus:outline-none" />
            <span className="text-xs text-amber-400">tokens</span>
            <div className="ml-auto text-xs text-[hsl(var(--muted-foreground))]">Color</div>
            <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="w-8 h-8 rounded border border-[hsl(var(--border))] cursor-pointer" />
          </div>
          <div className="flex gap-2">
            <button onClick={submit} className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm">Add Habit</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-sm">Cancel</button>
          </div>
        </div>
      )}

      {/* Habit list */}
      <div className="space-y-2">
        {habits.length === 0 && <div className="text-center py-8 text-[hsl(var(--muted-foreground))] text-sm">No habits yet.</div>}
        {habits.map((h) => {
          const done = h.lastCompleted === today;
          return (
            <div key={h.id} className={`flex items-center gap-3 p-3 rounded-xl bg-[hsl(var(--card))] border transition-colors ${done ? "border-green-800/40" : "border-[hsl(var(--border))]"}`}>
              <button onClick={() => toggleHabitToday(h.id)} className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center border-2 transition-colors ${done ? "bg-green-700/40 border-green-600" : "border-[hsl(var(--border))]"}`} style={{ borderColor: done ? undefined : h.color + "88" }}>
                {done && <Check size={14} className="text-green-400" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className={`text-sm ${done ? "line-through text-[hsl(var(--muted-foreground))]" : ""}`}>{h.title}</div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">{h.start}–{h.end} · streak {h.streak} · +{h.reward}t</div>
              </div>
              <button onClick={() => removeHabit(h.id)} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-red-400">
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
