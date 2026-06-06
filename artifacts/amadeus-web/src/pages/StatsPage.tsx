import { useAmadeus } from "@/contexts/AmadeusContext";
import { formatDivergence, colorForWorldline } from "@/lib/worldline";

const SKILLS = [
  "Focus", "Discipline", "Creativity", "Logic", "Memory",
  "Endurance", "Speed", "Planning", "Communication", "Learning"
];
const COLORS = ["#00bfff","#e63946","#4ade80","#f59e0b","#c084fc","#60a5fa","#f97316","#fbbf24","#34d399","#a78bfa"];

export function StatsPage() {
  const { economy, scores, tasks, habits, aiSkills, worldline } = useAmadeus();
  const completed = tasks.filter((t) => t.status === "completed");
  const failed = tasks.filter((t) => t.status === "failed");
  const total = tasks.length || 1;

  // Skill radar points
  const radarPoints = SKILLS.map((_, i) => {
    const skill = aiSkills.find((s) => s.name.toLowerCase() === SKILLS[i].toLowerCase());
    const value = skill ? Math.min(1, skill.fragments / 10 + skill.level * 0.05) : (i % 2 === 0 ? 0.1 : 0.05);
    return value;
  });

  const SVG_SIZE = 260;
  const CX = SVG_SIZE / 2, CY = SVG_SIZE / 2, MAX_R = 100;
  const N = SKILLS.length;
  function polarToXY(index: number, r: number) {
    const angle = (index / N) * 2 * Math.PI - Math.PI / 2;
    return { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
  }
  const radarPath = radarPoints.map((v, i) => { const p = polarToXY(i, v * MAX_R); return `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`; }).join(" ") + " Z";
  const wlColor = colorForWorldline(worldline.label);

  return (
    <div className="overflow-y-auto h-full px-4 py-4 space-y-4">
      <h1 className="font-bold text-lg">Stats</h1>

      {/* Economy overview */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Tokens</div>
          <div className="text-2xl font-bold text-amber-400">{economy.tokens}</div>
          <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">All time: {economy.xp} XP</div>
        </div>
        <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Level</div>
          <div className="text-2xl font-bold text-[hsl(var(--primary))]">{economy.level}</div>
          <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">Streak: {economy.streak} days</div>
        </div>
        <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Productivity</div>
          <div className="text-2xl font-bold text-green-400">{scores.productivity}%</div>
          <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">{completed.length}/{total} tasks</div>
        </div>
        <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Discipline</div>
          <div className="text-2xl font-bold text-purple-400">{scores.discipline}%</div>
          <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">Penalty x{economy.penaltyMultiplier}</div>
        </div>
      </div>

      {/* Worldline */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        <div className="text-xs text-[hsl(var(--muted-foreground))] font-mono mb-1">WORLDLINE DIVERGENCE</div>
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold font-mono" style={{ color: wlColor }}>{formatDivergence(worldline.divergence)}</div>
          <div className="text-sm font-mono" style={{ color: wlColor }}>{worldline.label}</div>
        </div>
        <div className="h-2 rounded-full bg-[hsl(var(--muted))] overflow-hidden mt-2">
          <div className="h-full divergence-bar transition-all duration-1000" style={{ width: `${Math.min(100, (worldline.divergence / 1.048596) * 100)}%` }} />
        </div>
        <div className="text-[10px] text-[hsl(var(--muted-foreground))] mt-1 font-mono">Target: 1.048596% (Steins;Gate)</div>
      </div>

      {/* Skill Hologram */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        <div className="text-sm font-semibold mb-3">Skill Hologram</div>
        <div className="flex justify-center">
          <svg width={SVG_SIZE} height={SVG_SIZE}>
            {/* Grid rings */}
            {[0.25, 0.5, 0.75, 1].map((scale) => {
              const pts = SKILLS.map((_, i) => { const p = polarToXY(i, scale * MAX_R); return `${p.x},${p.y}`; }).join(" ");
              return <polygon key={scale} points={pts} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={1} />;
            })}
            {/* Axes */}
            {SKILLS.map((_, i) => { const p = polarToXY(i, MAX_R); return <line key={i} x1={CX} y1={CY} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />; })}
            {/* Skill polygon */}
            <path d={radarPath} fill="hsl(195 100% 50% / 0.15)" stroke="hsl(195 100% 50%)" strokeWidth={2} style={{ filter: "drop-shadow(0 0 6px hsl(195 100% 50% / 0.6))" }} />
            {/* Labels */}
            {SKILLS.map((label, i) => { const p = polarToXY(i, MAX_R + 16); return <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fill={COLORS[i % COLORS.length]} fontSize={10} fontFamily="monospace">{label}</text>; })}
          </svg>
        </div>
      </div>

      {/* AI Skills list */}
      {aiSkills.length > 0 && (
        <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-sm font-semibold mb-3">Skill Records</div>
          <div className="space-y-2">
            {aiSkills.slice(0, 10).map((sk) => (
              <div key={sk.id} className="flex items-center gap-3">
                <div className="text-xs font-mono text-[hsl(var(--primary))] w-6">{sk.rank}</div>
                <div className="flex-1 text-sm">{sk.name}</div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">Lv{sk.level} · {sk.xp}xp</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Economy history */}
      {economy.history.length > 0 && (
        <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-sm font-semibold mb-3">Recent Activity</div>
          <div className="space-y-1">
            {economy.history.slice(-10).reverse().map((ev) => (
              <div key={ev.id} className="flex items-center justify-between text-xs">
                <span className="text-[hsl(var(--muted-foreground))] truncate">{ev.reason}</span>
                <span className={ev.delta >= 0 ? "text-green-400" : "text-red-400"}>{ev.delta >= 0 ? "+" : ""}{ev.delta}t</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
