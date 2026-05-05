import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { Card, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import {
  BUFF_LABELS,
  computeMood,
  evolutionStageForLevel,
  SPECIES_META,
} from "@/lib/pokemon";
import type { PokemonSpecies } from "@/lib/types";

const SPECIES_LIST: { id: PokemonSpecies; label: string; tagline: string }[] = [
  { id: "pikachu", label: "Pikachu", tagline: "Electric · Focus & Speed" },
  { id: "bulbasaur", label: "Bulbasaur", tagline: "Grass · Habit Growth" },
  { id: "charmander", label: "Charmander", tagline: "Fire · Token Blaze" },
  { id: "squirtle", label: "Squirtle", tagline: "Water · Streak Defense" },
];

export default function PokemonScreen() {
  const colors = useColors();
  const router = useRouter();
  const { pokemon, feedPokemon, petPokemon, unlockPokemon, economy } = useAmadeus();
  const [showUnlock, setShowUnlock] = useState(false);
  const [chosen, setChosen] = useState<PokemonSpecies>("pikachu");
  const [nickname, setNickname] = useState("");

  const meta = pokemon ? SPECIES_META[pokemon.species] : null;
  const stage = pokemon ? evolutionStageForLevel(pokemon.level) : 0;
  const mood = pokemon ? computeMood(pokemon.hunger, pokemon.affection, pokemon.energy) : "neutral";

  const moodEmoji: Record<string, string> = {
    happy: "😊", neutral: "😐", sad: "😢", excited: "🌟", sleeping: "😴",
  };

  function confirmUnlock() {
    if (!nickname.trim()) { Alert.alert("Name your partner."); return; }
    unlockPokemon(chosen, nickname.trim());
    setShowUnlock(false);
  }

  if (!pokemon || !pokemon.unlocked) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader title="POKEMON COMPANION" subtitle="Beat a SERN-level 5 mission to unlock your partner." />
        <Card style={{ alignItems: "center", gap: 12, paddingVertical: 32 }}>
          <Text style={{ fontSize: 64 }}>🥚</Text>
          <Text style={{ color: colors.mutedForeground, textAlign: "center", lineHeight: 18 }}>
            Your companion is waiting.{"\n"}Complete a high-stakes mission to unlock them.
          </Text>
          <PrimaryButton label="DEBUG: Unlock Now" icon="unlock" onPress={() => setShowUnlock(true)} variant="ghost" />
        </Card>

        {SPECIES_LIST.map((s) => {
          const m = SPECIES_META[s.id];
          return (
            <Card key={s.id} style={{ marginTop: 10, flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Text style={{ fontSize: 32 }}>{m.emoji[0]}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{s.label}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{s.tagline}</Text>
              </View>
              <View style={{ backgroundColor: m.color + "30", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                <Text style={{ color: m.color, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>{m.element}</Text>
              </View>
            </Card>
          );
        })}

        <Modal visible={showUnlock} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowUnlock(false)}>
          <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 16 }}>
            <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>Choose Your Partner</Text>
            {SPECIES_LIST.map((s) => {
              const m = SPECIES_META[s.id];
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setChosen(s.id)}
                  style={{
                    backgroundColor: chosen === s.id ? m.color + "20" : colors.card,
                    borderColor: chosen === s.id ? m.color : colors.border,
                    borderWidth: chosen === s.id ? 2 : 1,
                    borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
                  }}
                >
                  <Text style={{ fontSize: 28 }}>{m.emoji[0]}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{s.label}</Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{s.tagline}</Text>
                  </View>
                  {chosen === s.id && <Feather name="check-circle" size={20} color={m.color} />}
                </Pressable>
              );
            })}
            <TextInput
              value={nickname}
              onChangeText={setNickname}
              placeholder={`Nickname for ${SPECIES_META[chosen].evolutions[0]}...`}
              placeholderTextColor={colors.mutedForeground}
              style={{
                backgroundColor: colors.input, borderRadius: 10, color: colors.foreground,
                paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
              }}
            />
            <PrimaryButton label="Choose this partner" onPress={confirmUnlock} />
          </View>
        </Modal>
      </ScrollView>
    );
  }

  const buffsActive = pokemon.hunger >= 20 && pokemon.affection >= 20;
  const xpPct = pokemon.xpToNext > 0 ? pokemon.xp / pokemon.xpToNext : 1;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader title="POKEMON COMPANION" subtitle="Your partner in this worldline." />

      {/* Portrait card */}
      <Card style={{ alignItems: "center", gap: 8, paddingVertical: 24 }}>
        <Text style={{ fontSize: 7 * 10, lineHeight: 80 }}>{meta!.emoji[stage]}</Text>
        <Text style={{ color: meta!.color, fontSize: 22, fontFamily: "Inter_700Bold" }}>
          {pokemon.nickname}
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
          {meta!.evolutions[stage]} · Lv {pokemon.level} · {meta!.element}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 22 }}>{moodEmoji[mood]}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{mood.toUpperCase()}</Text>
        </View>

        {/* XP bar */}
        <View style={{ width: "100%", gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>XP</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>{pokemon.xp}/{pokemon.xpToNext}</Text>
          </View>
          <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3 }}>
            <View style={{ height: 6, backgroundColor: meta!.color, borderRadius: 3, width: `${Math.round(xpPct * 100)}%` }} />
          </View>
        </View>
      </Card>

      {/* Stat bars */}
      <Card style={{ marginTop: 12, gap: 10 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6 }}>VITAL STATS</Text>
        <StatBar label="Hunger" value={pokemon.hunger} color="#f97316" />
        <StatBar label="Affection" value={pokemon.affection} color="#ec4899" />
        <StatBar label="Energy" value={pokemon.energy} color="#60a5fa" />
      </Card>

      {/* Actions */}
      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="Feed 🍖" icon="heart" onPress={feedPokemon} />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="Pet 🤝" icon="smile" onPress={petPokemon} variant="ghost" />
        </View>
      </View>

      {/* Buffs */}
      <Card style={{ marginTop: 12, gap: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6 }}>ACTIVE BUFFS</Text>
          {!buffsActive && (
            <Text style={{ color: colors.destructive, fontSize: 11 }}>DEACTIVATED (low hunger/affection)</Text>
          )}
        </View>
        {SPECIES_META[pokemon.species].evolutions.slice(0, 1).map(() =>
          Object.entries(BUFF_LABELS).filter(([k]) => {
            const specBuffs = pokemon.species === "pikachu"
              ? ["focus_plus", "spark"]
              : pokemon.species === "bulbasaur"
              ? ["growth", "synthesis"]
              : pokemon.species === "charmander"
              ? ["blaze", "flame_charge"]
              : ["shell_armor", "surf"];
            return specBuffs.includes(k);
          }).map(([key, label]) => (
            <View key={key} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: buffsActive ? meta!.color : colors.border }} />
              <Text style={{ color: buffsActive ? colors.foreground : colors.mutedForeground, fontSize: 13 }}>{label}</Text>
            </View>
          ))
        )}
      </Card>

      {/* Info */}
      <Card style={{ marginTop: 12, gap: 6 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6 }}>INFO</Text>
        <InfoRow label="Evolution Stage" value={`${stage + 1}/3 — ${meta!.evolutions[stage]}`} />
        <InfoRow label="Missions Witnessed" value={String(pokemon.totalMissionsWitnessed)} />
        <InfoRow label="Times Petted" value={String(pokemon.totalPets)} />
        <InfoRow label="Born" value={new Date(pokemon.birthTimestamp).toLocaleDateString()} />
      </Card>
    </ScrollView>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <View style={{ gap: 3 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{label}</Text>
        <Text style={{ color, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>{value}/100</Text>
      </View>
      <View style={{ height: 8, backgroundColor: colors.border, borderRadius: 4 }}>
        <View style={{ height: 8, backgroundColor: color, borderRadius: 4, width: `${value}%`, opacity: value < 20 ? 0.5 : 1 }} />
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.foreground, fontSize: 12, fontFamily: "Inter_500Medium" }}>{value}</Text>
    </View>
  );
}
