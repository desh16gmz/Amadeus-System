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

// PokeAPI official artwork: fast CDN, works offline after cache
export function getPokemonSpriteUrl(species: PokemonSpecies, stage: number): string {
  const ids = SPECIES_META[species]?.pokeApiIds ?? [1, 2, 3];
  const id = ids[Math.min(stage, ids.length - 1)];
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

export function getPokemonAnimatedUrl(species: PokemonSpecies, stage: number): string {
  const ids = SPECIES_META[species]?.pokeApiIds ?? [1, 2, 3];
  const id = ids[Math.min(stage, ids.length - 1)];
  // Animated sprites available for Gen 1-5 base forms
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

export const SPECIES_META: Record<
  PokemonSpecies,
  { name: string; element: string; emoji: string[]; evolutions: string[]; color: string; pokeApiIds: number[] }
> = {
  pikachu: {
    name: "Pikachu",
    element: "Electric",
    emoji: ["⚡", "⚡⚡", "⚡⚡⚡"],
    evolutions: ["Pikachu", "Raichu", "Alolan Raichu"],
    color: "#fbbf24",
    pokeApiIds: [25, 26, 26],
  },
  bulbasaur: {
    name: "Bulbasaur",
    element: "Grass",
    emoji: ["🌿", "🌿🌿", "🌿🌿🌿"],
    evolutions: ["Bulbasaur", "Ivysaur", "Venusaur"],
    color: "#4ade80",
    pokeApiIds: [1, 2, 3],
  },
  charmander: {
    name: "Charmander",
    element: "Fire",
    emoji: ["🔥", "🔥🔥", "🔥🔥🔥"],
    evolutions: ["Charmander", "Charmeleon", "Charizard"],
    color: "#f97316",
    pokeApiIds: [4, 5, 6],
  },
  squirtle: {
    name: "Squirtle",
    element: "Water",
    emoji: ["💧", "💧💧", "💧💧💧"],
    evolutions: ["Squirtle", "Wartortle", "Blastoise"],
    color: "#60a5fa",
    pokeApiIds: [7, 8, 9],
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
  blaze: "+50% token bonus when HP < 50%",
  flame_charge: "Quest speed boost",
  shell_armor: "Penalty cap at 1×",
  surf: "+15% streak protection",
};

export function computeMood(hunger: number, affection: number, energy: number): PokemonMood {
  if (energy < 20) return "sleeping";
  if (hunger < 20 || affection < 20) return "sad";
  if (affection >= 80 && hunger >= 60) return "excited";
  if (hunger >= 50 && affection >= 50) return "happy";
  return "neutral";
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
