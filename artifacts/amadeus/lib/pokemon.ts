import type { PokemonBuff, PokemonMood, PokemonSpecies, PokemonState } from "./types";

export const POKEMON_XP_PER_LEVEL = 120;

export function xpToNext(level: number): number {
  return Math.floor(POKEMON_XP_PER_LEVEL * (1 + level * 0.1));
}

export function evolutionStageForLevel(level: number): number {
  if (level < 16) return 0;
  if (level < 36) return 1;
  return 2;
}

export const SPECIES_META: Record<
  PokemonSpecies,
  { name: string; element: string; emoji: string[]; evolutions: string[]; color: string }
> = {
  pikachu: {
    name: "Pikachu",
    element: "Electric",
    emoji: ["⚡", "⚡⚡", "⚡⚡⚡"],
    evolutions: ["Pikachu", "Raichu", "Alolan Raichu"],
    color: "#fbbf24",
  },
  bulbasaur: {
    name: "Bulbasaur",
    element: "Grass",
    emoji: ["🌿", "🌿🌿", "🌿🌿🌿"],
    evolutions: ["Bulbasaur", "Ivysaur", "Venusaur"],
    color: "#4ade80",
  },
  charmander: {
    name: "Charmander",
    element: "Fire",
    emoji: ["🔥", "🔥🔥", "🔥🔥🔥"],
    evolutions: ["Charmander", "Charmeleon", "Charizard"],
    color: "#f97316",
  },
  squirtle: {
    name: "Squirtle",
    element: "Water",
    emoji: ["💧", "💧💧", "💧💧💧"],
    evolutions: ["Squirtle", "Wartortle", "Blastoise"],
    color: "#60a5fa",
  },
};

export const SPECIES_BUFFS: Record<PokemonSpecies, PokemonBuff[]> = {
  pikachu: ["focus_plus", "spark"],
  bulbasaur: ["growth", "synthesis"],
  charmander: ["blaze", "flame_charge"],
  squirtle: ["shell_armor", "surf"],
};

export const BUFF_LABELS: Record<PokemonBuff, string> = {
  focus_plus: "+20% Focus Mode",
  spark: "5% chance 2× XP",
  growth: "+30% habit XP",
  synthesis: "+10 tokens / 3 habits",
  blaze: "+25% A/S reward tokens",
  flame_charge: "2× divergence shift (SSS)",
  shell_armor: "Block first daily penalty",
  surf: "Groq routing priority",
};

export function computeMood(hunger: number, affection: number, energy: number): PokemonMood {
  if (energy < 20) return "sleeping";
  if (hunger < 20 || affection < 20) return "sad";
  if (affection >= 80 && hunger >= 60) return "excited";
  if (hunger >= 50 && affection >= 50) return "happy";
  return "neutral";
}

export function getActiveBuffs(p: PokemonState): PokemonBuff[] {
  if (!p.unlocked) return [];
  if (p.hunger < 20 || p.affection < 20) return [];
  return SPECIES_BUFFS[p.species];
}

export function levelUpText(species: PokemonSpecies, level: number): string {
  const meta = SPECIES_META[species];
  const stage = evolutionStageForLevel(level);
  const prevStage = evolutionStageForLevel(level - 1);
  if (stage !== prevStage) {
    return `${meta.evolutions[prevStage]} evolved into ${meta.evolutions[stage]}!`;
  }
  return `${meta.evolutions[stage]} reached Lv ${level}!`;
}

export function pokemonPortraitLines(p: PokemonState): string[] {
  const meta = SPECIES_META[p.species];
  const stage = evolutionStageForLevel(p.level);
  const evo = meta.evolutions[stage];
  const el = meta.emoji[stage];
  const bar = "█".repeat(Math.floor(p.hunger / 10)) + "░".repeat(10 - Math.floor(p.hunger / 10));
  const affBar = "█".repeat(Math.floor(p.affection / 10)) + "░".repeat(10 - Math.floor(p.affection / 10));
  return [evo, el, `Hunger  [${bar}]`, `Affection [${affBar}]`];
}

export function makePokemon(species: PokemonSpecies, nickname: string): PokemonState {
  const now = Date.now();
  return {
    species,
    nickname,
    level: 1,
    xp: 0,
    xpToNext: xpToNext(1),
    hunger: 80,
    affection: 80,
    energy: 100,
    evolutionStage: 0,
    mood: "happy",
    buffsActive: SPECIES_BUFFS[species],
    totalPets: 0,
    totalMissionsWitnessed: 0,
    lastFedMs: now,
    lastPettedMs: now,
    birthTimestamp: now,
    unlocked: true,
  };
}
