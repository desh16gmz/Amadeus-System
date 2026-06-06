import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { SPECIES_META, BUFF_LABELS, getPokemonSpriteUrl } from "@/lib/pokemon";
import type { PokemonSpecies } from "@/lib/types";

export function PokemonPage() {
  const { pokemon, feedPokemon, petPokemon, unlockPokemon, addPokemonXP } = useAmadeus();
  const [selecting, setSelecting] = useState(false);
  const [nickname, setNickname] = useState("");
  const [species, setSpecies] = useState<PokemonSpecies>("pikachu");

  if (!pokemon || !pokemon.unlocked) {
    return (
      <div className="flex flex-col h-full overflow-y-auto px-4 py-4">
        <h1 className="font-bold text-lg mb-4">Companion</h1>
        {!selecting ? (
          <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center">
            <div className="text-6xl mb-2">🥚</div>
            <div className="font-bold text-lg">No companion yet</div>
            <div className="text-sm text-[hsl(var(--muted-foreground))] max-w-xs">Unlock a Pokémon companion to gain buffs and watch them grow alongside you.</div>
            <button onClick={() => setSelecting(true)} className="px-6 py-3 rounded-xl bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:opacity-90">
              Choose Companion
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-[hsl(var(--muted-foreground))]">Choose your starter:</div>
            <div className="grid grid-cols-2 gap-3">
              {(["pikachu","bulbasaur","charmander","squirtle"] as PokemonSpecies[]).map((s) => {
                const meta = SPECIES_META[s];
                return (
                  <button
                    key={s}
                    onClick={() => setSpecies(s)}
                    className={`p-4 rounded-xl bg-[hsl(var(--card))] border transition-colors flex flex-col items-center gap-2 ${species === s ? "border-[hsl(var(--primary))]" : "border-[hsl(var(--border))]"}`}
                  >
                    <img src={getPokemonSpriteUrl(s, 0)} alt={meta.name} className="w-16 h-16 object-contain" />
                    <div className="text-sm font-medium">{meta.name}</div>
                    <div className="text-xs" style={{ color: meta.color }}>{meta.element}</div>
                  </button>
                );
              })}
            </div>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Give them a nickname..."
              className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
            />
            <div className="flex gap-2">
              <button
                onClick={() => { unlockPokemon(species, nickname || SPECIES_META[species].name); setSelecting(false); }}
                className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm"
              >Unlock</button>
              <button onClick={() => setSelecting(false)} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-sm">Cancel</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const meta = SPECIES_META[pokemon.species];
  const xpPct = (pokemon.xp / pokemon.xpToNext) * 100;
  const evolutionName = meta.evolutions[pokemon.evolutionStage];

  return (
    <div className="overflow-y-auto h-full px-4 py-4 space-y-4">
      <h1 className="font-bold text-lg">Companion</h1>

      {/* Main card */}
      <div className="p-5 rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] flex gap-4 items-start">
        <div className="flex-shrink-0">
          <img src={getPokemonSpriteUrl(pokemon.species, pokemon.evolutionStage)} alt={pokemon.nickname} className="w-24 h-24 object-contain" />
          <div className="text-center text-2xl mt-1">
            {pokemon.mood === "happy" ? "😊" : pokemon.mood === "excited" ? "🤩" : pokemon.mood === "sad" ? "😢" : pokemon.mood === "sleeping" ? "😴" : "😐"}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-lg">{pokemon.nickname}</div>
          <div className="text-xs text-[hsl(var(--muted-foreground))]">{evolutionName} · Stage {pokemon.evolutionStage + 1} · {meta.element}</div>

          <div className="mt-3 space-y-2">
            <StatBar label="Hunger" value={pokemon.hunger} color="#f87171" />
            <StatBar label="Affection" value={pokemon.affection} color="#c084fc" />
            <StatBar label="Energy" value={pokemon.energy} color="#fbbf24" />
          </div>

          <div className="mt-2">
            <div className="text-[10px] text-[hsl(var(--muted-foreground))] mb-0.5 flex justify-between">
              <span>Level {pokemon.level}</span>
              <span>{pokemon.xp}/{pokemon.xpToNext} XP</span>
            </div>
            <div className="h-1.5 rounded-full bg-[hsl(var(--muted))] overflow-hidden">
              <div className="h-full rounded-full bg-blue-400 transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button onClick={feedPokemon} className="py-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] hover:border-orange-600/50 text-sm flex flex-col items-center gap-1">
          <span className="text-2xl">🍖</span>
          <span className="text-xs">Feed</span>
          <span className="text-[10px] text-[hsl(var(--muted-foreground))]">+30 hunger</span>
        </button>
        <button onClick={petPokemon} className="py-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] hover:border-pink-600/50 text-sm flex flex-col items-center gap-1">
          <span className="text-2xl">✋</span>
          <span className="text-xs">Pet</span>
          <span className="text-[10px] text-[hsl(var(--muted-foreground))]">+20 affection</span>
        </button>
      </div>

      {/* Active buffs */}
      <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        <div className="text-sm font-semibold mb-3">Active Buffs</div>
        <div className="space-y-2">
          {pokemon.buffsActive.map((buff) => (
            <div key={buff} className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.color }} />
              <span className="text-[hsl(var(--foreground))]">{BUFF_LABELS[buff] || buff}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Total Pets" value={pokemon.totalPets} />
        <StatCard label="Missions Seen" value={pokemon.totalMissionsWitnessed} />
        <StatCard label="Born" value={new Date(pokemon.birthTimestamp).toLocaleDateString()} />
      </div>

      {/* Debug */}
      <button onClick={() => addPokemonXP(20)} className="w-full py-2 rounded-lg bg-[hsl(var(--muted))] text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
        +20 XP (debug)
      </button>
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-[hsl(var(--muted-foreground))] mb-0.5">
        <span>{label}</span>
        <span>{value}/100</span>
      </div>
      <div className="h-1.5 rounded-full bg-[hsl(var(--muted))] overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
      <div className="text-sm font-bold text-[hsl(var(--primary))]">{value}</div>
      <div className="text-[10px] text-[hsl(var(--muted-foreground))]">{label}</div>
    </div>
  );
}
