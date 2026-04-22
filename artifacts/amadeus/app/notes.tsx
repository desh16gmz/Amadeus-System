import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { Card, Empty, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { uid } from "@/lib/storage";

type BlockType = "h1" | "h2" | "p" | "todo" | "bullet" | "code" | "quote" | "divider";

interface Block {
  id: string;
  type: BlockType;
  text: string;
  done?: boolean;
}

interface Note {
  id: string;
  title: string;
  blocks: Block[];
  ts: number;
}

const KEY = "amadeus.notes.v2";

const BLOCK_LABEL: Record<BlockType, string> = {
  h1: "H1",
  h2: "H2",
  p: "Text",
  todo: "Todo",
  bullet: "List",
  code: "Code",
  quote: "Quote",
  divider: "Divider",
};

const BLOCK_OPTIONS: BlockType[] = ["h1", "h2", "p", "todo", "bullet", "code", "quote", "divider"];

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
    const n: Note = {
      id: uid(),
      title: "Untitled",
      blocks: [{ id: uid(), type: "p", text: "" }],
      ts: Date.now(),
    };
    setNotes((p) => [n, ...p]);
    setEditing(n);
  };

  const persist = (next: Note) => {
    setEditing(next);
    setNotes((p) => p.map((x) => (x.id === next.id ? next : x)));
  };

  const updateBlock = (id: string, patch: Partial<Block>) => {
    if (!editing) return;
    persist({
      ...editing,
      ts: Date.now(),
      blocks: editing.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const addBlock = (after: string, type: BlockType = "p") => {
    if (!editing) return;
    const idx = editing.blocks.findIndex((b) => b.id === after);
    const next = [...editing.blocks];
    next.splice(idx + 1, 0, { id: uid(), type, text: "" });
    persist({ ...editing, ts: Date.now(), blocks: next });
  };

  const removeBlock = (id: string) => {
    if (!editing) return;
    if (editing.blocks.length <= 1) return;
    persist({ ...editing, ts: Date.now(), blocks: editing.blocks.filter((b) => b.id !== id) });
  };

  const setType = (id: string, type: BlockType) => updateBlock(id, { type });

  const remove = (id: string) => {
    setNotes((p) => p.filter((x) => x.id !== id));
    if (editing?.id === id) setEditing(null);
  };

  const askKurisu = async () => {
    if (!editing) return;
    const flat = editing.blocks
      .map((b) => {
        if (b.type === "todo") return `[${b.done ? "x" : " "}] ${b.text}`;
        if (b.type === "bullet") return `• ${b.text}`;
        if (b.type === "h1") return `# ${b.text}`;
        if (b.type === "h2") return `## ${b.text}`;
        if (b.type === "quote") return `> ${b.text}`;
        if (b.type === "code") return "```\n" + b.text + "\n```";
        if (b.type === "divider") return "---";
        return b.text;
      })
      .join("\n");
    await sendUser(`Review this note titled "${editing.title}" and give me one sharp insight or improvement:\n\n${flat}`);
  };

  const renderBlock = (b: Block) => {
    const baseStyle = {
      color: colors.foreground,
      fontFamily: "Inter_400Regular" as const,
      fontSize: 15,
      lineHeight: 22,
      flex: 1,
      paddingVertical: 4,
    };
    switch (b.type) {
      case "h1":
        return (
          <TextInput
            value={b.text}
            onChangeText={(t) => updateBlock(b.id, { text: t })}
            placeholder="Heading 1"
            placeholderTextColor={colors.mutedForeground}
            style={{ ...baseStyle, fontSize: 24, fontFamily: "Inter_700Bold" }}
            multiline
          />
        );
      case "h2":
        return (
          <TextInput
            value={b.text}
            onChangeText={(t) => updateBlock(b.id, { text: t })}
            placeholder="Heading 2"
            placeholderTextColor={colors.mutedForeground}
            style={{ ...baseStyle, fontSize: 19, fontFamily: "Inter_600SemiBold" }}
            multiline
          />
        );
      case "todo":
        return (
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8, flex: 1 }}>
            <Pressable onPress={() => updateBlock(b.id, { done: !b.done })} style={{ paddingTop: 6 }}>
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  borderWidth: 1.5,
                  borderColor: b.done ? colors.primary : colors.border,
                  backgroundColor: b.done ? colors.primary : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {b.done ? <Feather name="check" size={11} color="#fff" /> : null}
              </View>
            </Pressable>
            <TextInput
              value={b.text}
              onChangeText={(t) => updateBlock(b.id, { text: t })}
              placeholder="To-do"
              placeholderTextColor={colors.mutedForeground}
              style={{
                ...baseStyle,
                textDecorationLine: b.done ? "line-through" : "none",
                opacity: b.done ? 0.6 : 1,
              }}
              multiline
            />
          </View>
        );
      case "bullet":
        return (
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8, flex: 1 }}>
            <Text style={{ color: colors.foreground, fontSize: 15, paddingTop: 4 }}>•</Text>
            <TextInput
              value={b.text}
              onChangeText={(t) => updateBlock(b.id, { text: t })}
              placeholder="List item"
              placeholderTextColor={colors.mutedForeground}
              style={baseStyle}
              multiline
            />
          </View>
        );
      case "code":
        return (
          <View style={{ flex: 1, backgroundColor: colors.muted, borderRadius: 6, padding: 8 }}>
            <TextInput
              value={b.text}
              onChangeText={(t) => updateBlock(b.id, { text: t })}
              placeholder="code"
              placeholderTextColor={colors.mutedForeground}
              style={{ ...baseStyle, fontFamily: "Inter_500Medium", fontSize: 13 }}
              multiline
            />
          </View>
        );
      case "quote":
        return (
          <View style={{ flexDirection: "row", flex: 1, gap: 8, borderLeftWidth: 3, borderLeftColor: colors.primary, paddingLeft: 8 }}>
            <TextInput
              value={b.text}
              onChangeText={(t) => updateBlock(b.id, { text: t })}
              placeholder="Quote"
              placeholderTextColor={colors.mutedForeground}
              style={{ ...baseStyle, fontStyle: "italic" }}
              multiline
            />
          </View>
        );
      case "divider":
        return <View style={{ height: 1, backgroundColor: colors.border, flex: 1, marginVertical: 12 }} />;
      default:
        return (
          <TextInput
            value={b.text}
            onChangeText={(t) => updateBlock(b.id, { text: t })}
            placeholder="Type something..."
            placeholderTextColor={colors.mutedForeground}
            style={baseStyle}
            multiline
          />
        );
    }
  };

  if (editing) {
    return (
      <>
        <Stack.Screen options={{ title: "Note" }} />
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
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
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 200 }}>
            <TextInput
              value={editing.title}
              onChangeText={(t) => persist({ ...editing, title: t, ts: Date.now() })}
              style={{
                color: colors.foreground,
                fontSize: 28,
                fontFamily: "Inter_700Bold",
                paddingVertical: 6,
                marginBottom: 8,
              }}
              placeholder="Untitled"
              placeholderTextColor={colors.mutedForeground}
            />
            {editing.blocks.map((b) => (
              <View key={b.id} style={{ flexDirection: "row", alignItems: "flex-start", gap: 6, marginVertical: 2 }}>
                <View style={{ flex: 1, flexDirection: "row", alignItems: "flex-start" }}>{renderBlock(b)}</View>
                <Pressable onPress={() => removeBlock(b.id)} style={{ padding: 6, opacity: 0.4 }}>
                  <Feather name="x" size={14} color={colors.foreground} />
                </Pressable>
              </View>
            ))}
            <View style={{ marginTop: 16 }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 6 }}>ADD BLOCK</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {BLOCK_OPTIONS.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => addBlock(editing.blocks[editing.blocks.length - 1].id, t)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.card,
                    }}
                  >
                    <Text style={{ color: colors.foreground, fontSize: 11 }}>{BLOCK_LABEL[t]}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </ScrollView>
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
          subtitle="Block-based, Notion-style. Headings, todos, lists, quotes, code."
          right={<PrimaryButton label="New" icon="plus" onPress={create} />}
        />
        {notes.length === 0 ? (
          <Empty title="No notes yet" hint="Tap New to start." icon="file-text" />
        ) : (
          <View style={{ gap: 8 }}>
            {notes.map((n) => {
              const preview = n.blocks
                .filter((b) => b.text)
                .slice(0, 2)
                .map((b) => b.text)
                .join(" · ");
              const todos = n.blocks.filter((b) => b.type === "todo");
              return (
                <Pressable key={n.id} onPress={() => setEditing(n)}>
                  <Card>
                    <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }} numberOfLines={1}>
                      {n.title || "Untitled"}
                    </Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }} numberOfLines={2}>
                      {preview || "Empty note"}
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
                      <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
                        {n.blocks.length} blocks
                      </Text>
                      {todos.length > 0 ? (
                        <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
                          {todos.filter((t) => t.done).length}/{todos.length} done
                        </Text>
                      ) : null}
                      <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
                        {new Date(n.ts).toLocaleDateString()}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </>
  );
}
