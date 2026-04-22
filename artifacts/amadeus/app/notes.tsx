import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { Card, Empty, FieldInput, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { uid } from "@/lib/storage";

interface Note {
  id: string;
  title: string;
  body: string;
  ts: number;
}

const KEY = "amadeus.notes.v1";

export default function NotesScreen() {
  const colors = useColors();
  const { sendUser } = useAmadeus();
  const [notes, setNotes] = useState<Note[]>([]);
  const [editing, setEditing] = useState<Note | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v) {
        try { setNotes(JSON.parse(v)); } catch { /* ignore */ }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(notes));
  }, [notes]);

  const create = () => {
    const n: Note = { id: uid(), title: "Untitled", body: "", ts: Date.now() };
    setNotes((p) => [n, ...p]);
    setEditing(n);
  };

  const save = (patch: Partial<Note>) => {
    if (!editing) return;
    const updated = { ...editing, ...patch, ts: Date.now() };
    setEditing(updated);
    setNotes((p) => p.map((x) => (x.id === updated.id ? updated : x)));
  };

  const remove = (id: string) => {
    setNotes((p) => p.filter((x) => x.id !== id));
    if (editing?.id === id) setEditing(null);
  };

  const askKurisu = async () => {
    if (!editing) return;
    await sendUser(`Review this note titled "${editing.title}" and give me one sharp insight or improvement:\n\n${editing.body}`);
  };

  if (editing) {
    return (
      <>
        <Stack.Screen options={{ title: "Note" }} />
        <View style={{ flex: 1, backgroundColor: colors.background, padding: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Pressable onPress={() => setEditing(null)} style={{ padding: 6 }}>
              <Feather name="chevron-left" size={22} color={colors.foreground} />
            </Pressable>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
              {new Date(editing.ts).toLocaleString()}
            </Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={askKurisu} style={{ padding: 6 }}>
              <Feather name="message-circle" size={18} color={colors.primary} />
            </Pressable>
            <Pressable onPress={() => remove(editing.id)} style={{ padding: 6 }}>
              <Feather name="trash-2" size={18} color={colors.destructive} />
            </Pressable>
          </View>
          <TextInput
            value={editing.title}
            onChangeText={(t) => save({ title: t })}
            style={{
              color: colors.foreground,
              fontSize: 24,
              fontFamily: "Inter_700Bold",
              paddingVertical: 6,
            }}
            placeholder="Title"
            placeholderTextColor={colors.mutedForeground}
          />
          <TextInput
            value={editing.body}
            onChangeText={(t) => save({ body: t })}
            multiline
            style={{
              flex: 1,
              color: colors.foreground,
              fontSize: 15,
              lineHeight: 22,
              textAlignVertical: "top",
              paddingTop: 10,
            }}
            placeholder="Start writing..."
            placeholderTextColor={colors.mutedForeground}
          />
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: "Notes" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader
          title="Notes"
          subtitle="Long-form thinking. Kurisu can review on demand."
          right={<PrimaryButton label="New" icon="plus" onPress={create} />}
        />
        {notes.length === 0 ? (
          <Empty title="No notes yet" hint="Tap New to start writing." icon="file-text" />
        ) : (
          <View style={{ gap: 8 }}>
            {notes.map((n) => (
              <Pressable key={n.id} onPress={() => setEditing(n)}>
                <Card>
                  <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }} numberOfLines={1}>
                    {n.title || "Untitled"}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }} numberOfLines={2}>
                    {n.body || "Empty note"}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 10, marginTop: 6 }}>
                    {new Date(n.ts).toLocaleString()}
                  </Text>
                </Card>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}
