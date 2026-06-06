import { useAmadeus } from "@/contexts/AmadeusContext";
import { formatDivergence, WORLDLINE_OPTIONS, colorForWorldline } from "@/lib/worldline";
import { SPECIES_META, getPokemonSpriteUrl } from "@/lib/pokemon";
import { Link } from "wouter";
import { CheckSquare, Clock, DollarSign, BarChart2, Gamepad2, Timer, ShoppingBag, StickyNote, Zap } from "lucide-react";

export function HubPage() {
  const { worldline, pokemon, economy, tasks, habits, missions } = useAmadeus();
  const wl = WORLDLINE_OPTIONS.find((w) => w.label === worldline.label);
  const color = colorForWorldline(worldline.label);
  const open = tasks.filter((t) => t.status === "open").length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  const modules = [
    { to: "/tasks", icon: CheckSquare, label: "Tasks", sub: `${open} open`, color: "text-cyan-400" },
    { to: "/timeline", icon: Clock, label: "Timeline", sub: `${habits.length} habits`, color: "text-purple-400" },
    { to: "/stats", icon: BarChart2, label: "Stats", sub: `Lv ${economy.level}`, color: "text-yellow-400" },
    { to: "/pokemon", icon: Gamepad2, label: "Companion", sub: pokemon ? pokemon.nickname : "Unlock", color: "text-green-400" },
    { to: "/timer", icon: Timer, label: "Timer", sub: "Pomodoro", color: "text-orange-400" },
    { to: "/finance", icon: DollarSign, label: "Finance", sub: "Track ¥", color: "text-emerald-400" },
    { to: "/store", icon: ShoppingBag, label: "Store", sub: `${economy.tokens}t`, color: "text-amber-400" },
    { to: "/notes", icon: StickyNote, label: "Notes", sub: "Workspace", color: "text-blue-400" },
  ];

  return (
    <div className="overflow-y-auto h-full px-4 py-4 space-y-4">
      <h1 className="font-bold text-lg">Command Hub</h1>

      {/* Worldline card */}
      <div className="p-5 rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-mono text-[hsl(var(--muted-foreground))]">WORLDLINE DIVERGENCE</div>
            <div className="text-3xl font-bold font-mono mt-1" style={{ color }}>
              {formatDivergence(worldline.divergence)}
            </div>
            <div className="text-sm font-mono mt-0.5" style={{ color }}>{worldline.label} worldline</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Economy</div>
            <div className="text-xl font-bold text-amber-400">{economy.tokens}<span className="text-xs ml-1">tokens</span></div>
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Lv {economy.level} · {economy.xp}XP · Streak {economy.streak}</div>
          </div>
        </div>

        <div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))] mb-1 font-mono">
            {formatDivergence(worldline.divergence)} / 1.048596%
          </div>
          <div className="h-2 rounded-full bg-[hsl(var(--muted))] overflow-hidden">
            <div className="h-full divergence-bar transition-all duration-1000" style={{ width: `${Math.min(100, (worldline.divergence / 1.048596) * 100)}%` }} />
          </div>
        </div>

        {wl && (
          <div className="text-xs text-[hsl(var(--muted-foreground))] italic">{wl.desc}</div>
        )}
      </div>

      {/* Pokemon widget */}
      {pokemon && pokemon.unlocked ? (
        <Link to="/pokemon" className="block p-4 rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.3)] transition-colors">
          <div className="flex items-center gap-4">
            <img
              src={getPokemonSpriteUrl(pokemon.species, pokemon.evolutionStage)}
              alt={pokemon.nickname}
              className="w-16 h-16 object-contain"
            />
            <div className="flex-1">
              <div className="font-semibold">{pokemon.nickname}</div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">
                {SPECIES_META[pokemon.species].evolutions[pokemon.evolutionStage]} · Lv {pokemon.level}
              </div>
              <div className="text-xs mt-1">{pokemon.mood === "happy" ? "😊" : pokemon.mood === "excited" ? "🤩" : pokemon.mood === "sad" ? "😢" : pokemon.mood === "sleeping" ? "😴" : "😐"} {pokemon.mood}</div>
              <div className="flex gap-2 mt-2">
                <StatBar label="♥" value={pokemon.hunger} color="#f87171" />
                <StatBar label="★" value={pokemon.affection} color="#c084fc" />
                <StatBar label="⚡" value={pokemon.energy} color="#fbbf24" />
              </div>
            </div>
          </div>
        </Link>
      ) : (
        <Link to="/pokemon" className="block p-4 rounded-2xl bg-[hsl(var(--card))] border border-dashed border-[hsl(var(--border))] text-center text-sm text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--primary)/0.3)] transition-colors">
          <Gamepad2 className="mx-auto mb-2 opacity-40" size={24} />
          <div>Unlock a Pokémon companion</div>
        </Link>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
          <div className="text-xl font-bold text-cyan-400">{open}</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">Open Tasks</div>
        </div>
        <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
          <div className="text-xl font-bold text-green-400">{completed}</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">Completed</div>
        </div>
        <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
          <div className="text-xl font-bold text-purple-400">{missions.length}</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">Missions</div>
        </div>
      </div>

      {/* Modules grid */}
      <div className="grid grid-cols-2 gap-2">
        {modules.map(({ to, icon: Icon, label, sub, color: c }) => (
          <Link key={to} to={to} className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.3)] transition-colors flex items-center gap-3">
            <Icon size={20} className={c} />
            <div>
              <div className="text-sm font-medium">{label}</div>
              <div className="text-[10px] text-[hsl(var(--muted-foreground))]">{sub}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex-1">
      <div className="text-[9px] text-[hsl(var(--muted-foreground))] mb-0.5">{label}</div>
      <div className="h-1 rounded-full bg-[hsl(var(--muted))] overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
