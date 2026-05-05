import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View,
} from "react-native";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import {
  BUFF_LABELS, SPECIES_BUFFS, computeMood, evolutionStageForLevel,
  getPokemonSpriteUrl, SPECIES_META,
} from "@/lib/pokemon";
import type { PokemonSpecies } from "@/lib/types";

const SPECIES_LIST: { id: PokemonSpecies; tagline: string }[] = [
  { id: "pikachu",    tagline: "Electric · Focus & Speed" },
  { id: "bulbasaur",  tagline: "Grass · Habit Growth" },
  { id: "charmander", tagline: "Fire · Token Blaze" },
  { id: "squirtle",   tagline: "Water · Streak Defense" },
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
  const moodColor: Record<string, string> = {
    happy: colors.success, neutral: colors.mutedForeground, sad: colors.destructive,
    excited: "#fbbf24", sleeping: "#a855f7",
  };

  function confirmUnlock() {
    if (!nickname.trim()) { Alert.alert("Name your partner."); return; }
    unlockPokemon(chosen, nickname.trim());
    setShowUnlock(false);
  }

  if (!pokemon || !pokemon.unlocked) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
        {/* Header */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Pressable onPress={() => router.back()} style={{ padding: 8 }}>
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold", flex: 1 }}>Pokemon Companion</Text>
        </View>

        <View style={{ alignItems: "center", gap: 16, paddingVertical: 40 }}>
          <Text style={{ fontSize: 72 }}>🥚</Text>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>Partner Awaiting</Text>
          <Text style={{ color: colors.mutedForeground, textAlign: "center", fontSize: 15, lineHeight: 22 }}>
            Your companion witnesses every mission and grows stronger as you complete tasks.{"\n"}
            Complete a SERN-level mission to unlock them.
          </Text>
          <Pressable
            onPress={() => setShowUnlock(true)}
            style={{ backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14, marginTop: 8 }}
          >
            <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 }}>Choose Partner</Text>
          </Pressable>
        </View>

        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: 12, marginBottom: 12 }}>
          AVAILABLE PARTNERS
        </Text>

        {SPECIES_LIST.map((s) => {
          const m = SPECIES_META[s.id];
          const spriteUrl = getPokemonSpriteUrl(s.id, 0);
          return (
            <Pressable
              key={s.id}
              onPress={() => { setChosen(s.id); setShowUnlock(true); }}
              style={{
                backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
                borderRadius: 16, padding: 16, marginBottom: 10,
                flexDirection: "row", alignItems: "center", gap: 14,
              }}
            >
              <Image
                source={{ uri: spriteUrl }}
                style={{ width: 64, height: 64 }}
                resizeMode="contain"
                onError={() => {}}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 16 }}>{m.name}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 2 }}>{s.tagline}</Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                  {SPECIES_BUFFS[s.id].map((b) => (
                    <View key={b} style={{ backgroundColor: m.color + "25", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
                      <Text style={{ color: m.color, fontSize: 11, fontFamily: "Inter_500Medium" }}>{BUFF_LABELS[b]}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={{ backgroundColor: m.color + "20", borderRadius: 20, padding: 8 }}>
                <Feather name="chevron-right" size={16} color={m.color} />
              </View>
            </Pressable>
          );
        })}

        <Modal visible={showUnlock} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowUnlock(false)}>
          <View style={{ flex: 1, backgroundColor: colors.background, padding: 24 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>Choose Your Partner</Text>
              <Pressable onPress={() => setShowUnlock(false)} style={{ padding: 4 }}>
                <Feather name="x" size={24} color={colors.foreground} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 10 }}>
              {SPECIES_LIST.map((s) => {
                const m = SPECIES_META[s.id];
                const spriteUrl = getPokemonSpriteUrl(s.id, 0);
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => setChosen(s.id)}
                    style={{
                      backgroundColor: chosen === s.id ? m.color + "20" : colors.card,
                      borderColor: chosen === s.id ? m.color : colors.border,
                      borderWidth: chosen === s.id ? 2 : 1,
                      borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
                    }}
                  >
                    <Image source={{ uri: spriteUrl }} style={{ width: 56, height: 56 }} resizeMode="contain" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>{m.name}</Text>
                      <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{s.tagline}</Text>
                    </View>
                    {chosen === s.id && <Feather name="check-circle" size={22} color={m.color} />}
                  </Pressable>
                );
              })}

              <View style={{ marginTop: 8 }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 13, marginBottom: 8 }}>Nickname</Text>
                <TextInput
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder={`Give ${SPECIES_META[chosen].evolutions[0]} a name...`}
                  placeholderTextColor={colors.mutedForeground}
                  style={{
                    backgroundColor: colors.card, borderRadius: 12, color: colors.foreground,
                    paddingHorizontal: 16, paddingVertical: 14, fontSize: 16,
                    borderWidth: 1, borderColor: colors.border,
                  }}
                />
              </View>

              <Pressable
                onPress={confirmUnlock}
                style={{ backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 8 }}
              >
                <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 }}>Choose {SPECIES_META[chosen].evolutions[0]}</Text>
              </Pressable>
            </ScrollView>
          </View>
        </Modal>
      </ScrollView>
    );
  }

  const spriteUrl = getPokemonSpriteUrl(pokemon.species, stage);
  const buffsActive = pokemon.hunger >= 20 && pokemon.affection >= 20;
  const xpPct = pokemon.xpToNext > 0 ? pokemon.xp / pokemon.xpToNext : 1;
  const activeBuffs = SPECIES_BUFFS[pokemon.species];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8 }}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold", flex: 1 }}>Pokemon Companion</Text>
        <View style={{ backgroundColor: meta!.color + "20", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ color: meta!.color, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>{meta!.element}</Text>
        </View>
      </View>

      {/* Main portrait card */}
      <View style={{
        backgroundColor: colors.card, borderRadius: 24, borderWidth: 1,
        borderColor: meta!.color + "40", padding: 24, alignItems: "center", gap: 12, marginBottom: 16,
      }}>
        <Image
          source={{ uri: spriteUrl }}
          style={{ width: 160, height: 160 }}
          resizeMode="contain"
          onError={() => {}}
        />
        <View style={{ alignItems: "center", gap: 4 }}>
          <Text style={{ color: meta!.color, fontSize: 26, fontFamily: "Inter_700Bold" }}>{pokemon.nickname}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 15 }}>
            {meta!.evolutions[stage]} · Lv {pokemon.level} · {meta!.element}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
            <Text style={{ fontSize: 20 }}>{moodEmoji[mood]}</Text>
            <Text style={{ color: moodColor[mood], fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
              {mood.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* XP bar */}
        <View style={{ width: "100%", gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>EXP</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{pokemon.xp} / {pokemon.xpToNext}</Text>
          </View>
          <View style={{ height: 8, backgroundColor: colors.border, borderRadius: 4, overflow: "hidden" }}>
            <View style={{ height: 8, backgroundColor: meta!.color, borderRadius: 4, width: `${Math.min(100, Math.round(xpPct * 100))}%` }} />
          </View>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: "center" }}>
            Stage {stage + 1}/3 → {stage < 2 ? meta!.evolutions[stage + 1] : "Max Evolution"}
          </Text>
        </View>
      </View>

      {/* Vital Stats */}
      <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 12, gap: 14 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 }}>VITAL STATS</Text>
        <StatBar label="Hunger" value={pokemon.hunger} color="#f97316" icon="🍖" />
        <StatBar label="Affection" value={pokemon.affection} color="#ec4899" icon="💕" />
        <StatBar label="Energy" value={pokemon.energy} color="#60a5fa" icon="⚡" />
      </View>

      {/* Actions */}
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
        <Pressable
          onPress={feedPokemon}
          style={{ flex: 1, backgroundColor: "#f97316", borderRadius: 14, paddingVertical: 16, alignItems: "center", gap: 4 }}
        >
          <Text style={{ fontSize: 24 }}>🍖</Text>
          <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 }}>Feed</Text>
        </Pressable>
        <Pressable
          onPress={petPokemon}
          style={{ flex: 1, backgroundColor: "#ec4899", borderRadius: 14, paddingVertical: 16, alignItems: "center", gap: 4 }}
        >
          <Text style={{ fontSize: 24 }}>🤝</Text>
          <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 }}>Pet</Text>
        </Pressable>
      </View>

      {/* Active Buffs */}
      <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 12, gap: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 }}>ACTIVE BUFFS</Text>
          <View style={{
            backgroundColor: buffsActive ? colors.success + "20" : colors.destructive + "20",
            borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
          }}>
            <Text style={{ color: buffsActive ? colors.success : colors.destructive, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
              {buffsActive ? "ACTIVE" : "DEACTIVATED"}
            </Text>
          </View>
        </View>
        {activeBuffs.map((b) => (
          <View key={b} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: buffsActive ? meta!.color : colors.border }} />
            <Text style={{ color: buffsActive ? colors.foreground : colors.mutedForeground, fontSize: 14 }}>{BUFF_LABELS[b]}</Text>
          </View>
        ))}
        {!buffsActive && (
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontStyle: "italic" }}>
            Feed and pet your partner to restore buffs.
          </Text>
        )}
      </View>

      {/* Info grid */}
      <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 10 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 }}>PARTNER INFO</Text>
        <InfoRow label="Evolution" value={`${meta!.evolutions[stage]} (Stage ${stage + 1}/3)`} />
        <InfoRow label="Missions Witnessed" value={String(pokemon.totalMissionsWitnessed)} />
        <InfoRow label="Times Petted" value={String(pokemon.totalPets)} />
        <InfoRow label="Born" value={new Date(pokemon.birthTimestamp).toLocaleDateString()} />
      </View>
    </ScrollView>
  );
}

function StatBar({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  const colors = useColors();
  const isLow = value < 25;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={{ fontSize: 14 }}>{icon}</Text>
          <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_500Medium" }}>{label}</Text>
        </View>
        <Text style={{ color: isLow ? colors.destructive : color, fontSize: 14, fontFamily: "Inter_700Bold" }}>
          {value}%{isLow ? " ⚠️" : ""}
        </Text>
      </View>
      <View style={{ height: 10, backgroundColor: colors.border, borderRadius: 5, overflow: "hidden" }}>
        <View style={{ height: 10, backgroundColor: isLow ? colors.destructive : color, borderRadius: 5, width: `${value}%` }} />
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 2 }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_500Medium" }}>{value}</Text>
    </View>
  );
}
