import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionCard } from "@/components/ActionCard";
import { MarkdownText } from "@/components/MarkdownText";
import { VoiceGraph } from "@/components/VoiceGraph";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { ChatTurn } from "@/lib/types";

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    chat,
    sendUser,
    isStreaming,
    activeProvider,
    voiceLevel,
    abort,
    verification,
    answerVerification,
    cancelVerification,
    economy,
    mode,
    sessions,
    currentSessionId,
    createSession,
    switchSession,
    renameSession,
    deleteSession,
    clearCurrentSession,
    markActionExecuted,
    cancelAction,
  } = useAmadeus();
  const [input, setInput] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const data = useMemo(() => {
    const arr = [...chat];
    arr.reverse();
    return arr;
  }, [chat]);

  const send = useCallback(async () => {
    const t = input.trim();
    if (!t) return;
    setInput("");
    if (verification && verification.state === "questions") {
      await answerVerification(t);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendUser(t);
  }, [input, sendUser, verification, answerVerification]);

  const renderItem = useCallback(
    ({ item }: { item: ChatTurn }) => (
      <Bubble
        turn={item}
        onActionDone={(actionId, result) => markActionExecuted(item.id, actionId, result)}
        onActionCancel={(actionId) => cancelAction(item.id, actionId)}
      />
    ),
    [markActionExecuted, cancelAction]
  );

  const verifyingQuestion =
    verification && verification.state === "questions"
      ? verification.questions[verification.answers.length]
      : null;

  const currentSession = sessions.find((s) => s.id === currentSessionId);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "padding"}
      keyboardVerticalOffset={50}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={[styles.statusBar, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => setDrawerOpen(true)} hitSlop={10} style={{ padding: 2 }}>
          <Feather name="menu" size={16} color={colors.foreground} />
        </Pressable>
        <View style={[styles.dot, { backgroundColor: isStreaming ? colors.primary : colors.success }]} />
        <Text
          numberOfLines={1}
          style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium", maxWidth: 160 }}
        >
          {isStreaming
            ? `LINK · ${activeProvider?.toUpperCase() || "ROUTING"}`
            : currentSession?.title || `MODE ${mode.toUpperCase()}`}
        </Text>
        <View style={{ flex: 1 }} />
        <Pressable onPress={createSession} hitSlop={8} style={{ padding: 2, marginRight: 4 }}>
          <Feather name="plus" size={14} color={colors.mutedForeground} />
        </Pressable>
        <Feather name="zap" size={12} color={colors.primary} />
        <Text style={{ color: colors.foreground, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>
          {economy.tokens} TKN
        </Text>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 }}>
        <VoiceGraph active={isStreaming} level={Math.max(0.3, voiceLevel)} />
      </View>

      <FlatList
        inverted
        data={data}
        keyExtractor={(it) => it.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        ListFooterComponent={
          chat.length === 0 ? (
            <View style={{ paddingVertical: 40, alignItems: "center" }}>
              <Text style={{ color: colors.mutedForeground, textAlign: "center", lineHeight: 18 }}>
                AMADEUS online. Configure a provider in the Hub if you haven&apos;t.{"\n"}
                Then talk to me, Desh.
              </Text>
            </View>
          ) : null
        }
      />

      {verification ? (
        <View style={[styles.verifyBar, { backgroundColor: colors.accent, borderColor: colors.border }]}>
          <Feather name="shield" size={14} color={colors.accentForeground} />
          <Text style={{ color: colors.accentForeground, fontSize: 12, flex: 1 }}>
            {verification.state === "questions"
              ? `Verification ${verification.answers.length + 1}/${verification.questions.length} — ${verification.taskTitle}`
              : verification.state === "judging"
              ? "Judging your answers..."
              : `Verdict: ${verification.verdict?.toUpperCase()}`}
          </Text>
          <Pressable onPress={cancelVerification}>
            <Feather name="x" size={16} color={colors.accentForeground} />
          </Pressable>
        </View>
      ) : null}

      {verifyingQuestion ? (
        <View style={[styles.qBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ color: colors.mutedForeground, fontSize: 10, marginBottom: 4, letterSpacing: 0.8 }}>
            QUESTION {verification!.answers.length + 1}
          </Text>
          <Text style={{ color: colors.foreground, fontSize: 14 }}>{verifyingQuestion}</Text>
        </View>
      ) : null}

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            paddingBottom: Math.max(12, insets.bottom),
          },
        ]}
      >
        <TextInput
          ref={inputRef}
          value={input}
          onChangeText={setInput}
          placeholder={verifyingQuestion ? "Answer the question..." : "Speak, Desh."}
          placeholderTextColor={colors.mutedForeground}
          multiline
          style={[styles.input, { color: colors.foreground, backgroundColor: colors.input }]}
          onSubmitEditing={send}
        />
        {isStreaming ? (
          <Pressable onPress={abort} style={[styles.sendBtn, { backgroundColor: colors.destructive }]}>
            <Feather name="square" size={18} color={colors.primaryForeground} />
          </Pressable>
        ) : (
          <Pressable onPress={send} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
            <Feather name="arrow-up" size={20} color={colors.primaryForeground} />
          </Pressable>
        )}
      </View>

      <SessionsDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sessions={sessions}
        currentId={currentSessionId}
        onCreate={() => {
          createSession();
          setDrawerOpen(false);
        }}
        onSwitch={(id) => {
          switchSession(id);
          setDrawerOpen(false);
        }}
        onRename={renameSession}
        onDelete={deleteSession}
        onClear={clearCurrentSession}
      />
    </KeyboardAvoidingView>
  );
}

function Bubble({
  turn,
  onActionDone,
  onActionCancel,
}: {
  turn: ChatTurn;
  onActionDone: (actionId: string, result?: string) => void;
  onActionCancel: (actionId: string) => void;
}) {
  const colors = useColors();
  const isUser = turn.role === "user";
  const isSystem = turn.role === "system";

  if (isSystem) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 4 }}>
        <View
          style={{
            backgroundColor: colors.muted,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 6,
            maxWidth: "92%",
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: 11, textAlign: "center" }}>
            {turn.content}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ alignItems: isUser ? "flex-end" : "flex-start", gap: 6 }}>
      <View
        style={{
          maxWidth: "85%",
          backgroundColor: isUser ? colors.primary : colors.card,
          borderColor: isUser ? "transparent" : colors.border,
          borderWidth: 1,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        {!isUser ? (
          <Text
            style={{
              color: colors.primary,
              fontSize: 10,
              fontFamily: "Inter_600SemiBold",
              marginBottom: 4,
              letterSpacing: 1,
            }}
          >
            KURISU
          </Text>
        ) : null}
        {isUser ? (
          <Text
            style={{
              color: colors.primaryForeground,
              fontSize: 14,
              lineHeight: 20,
              fontFamily: "Inter_400Regular",
            }}
          >
            {turn.content || (turn.pending ? "..." : "")}
          </Text>
        ) : (
          <MarkdownText
            text={turn.content || (turn.pending ? "…" : "")}
            baseColor={colors.foreground}
            size={14}
          />
        )}
        {turn.provider ? (
          <Text style={{ color: colors.mutedForeground, fontSize: 9, marginTop: 4 }}>
            via {turn.provider}
          </Text>
        ) : null}
      </View>
      {turn.actions && turn.actions.length ? (
        <View style={{ width: "92%", gap: 6 }}>
          {turn.actions.map((pa) => (
            <ActionCard
              key={pa.id}
              parsed={pa}
              onMarkExecuted={(id, result) => onActionDone(id, result)}
              onCancel={(id) => onActionCancel(id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function SessionsDrawer({
  visible,
  onClose,
  sessions,
  currentId,
  onCreate,
  onSwitch,
  onRename,
  onDelete,
  onClear,
}: {
  visible: boolean;
  onClose: () => void;
  sessions: { id: string; title: string; lastMessageAt: number; chat: ChatTurn[] }[];
  currentId: string;
  onCreate: () => void;
  onSwitch: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const sorted = useMemo(
    () => [...sessions].sort((a, b) => b.lastMessageAt - a.lastMessageAt),
    [sessions]
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: "82%",
            backgroundColor: colors.background,
            borderRightWidth: 1,
            borderRightColor: colors.border,
            paddingTop: insets.top + 12,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 10 }}>
            <Text style={{ color: colors.foreground, fontSize: 16, fontFamily: "Inter_600SemiBold", flex: 1 }}>
              Conversations
            </Text>
            <Pressable
              onPress={onCreate}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                backgroundColor: colors.primary,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 10,
              }}
            >
              <Feather name="plus" size={14} color={colors.primaryForeground} />
              <Text style={{ color: colors.primaryForeground, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>
                New
              </Text>
            </Pressable>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ScrollView contentContainerStyle={{ padding: 12, gap: 6 }}>
            {sorted.map((s) => {
              const active = s.id === currentId;
              const lastTurn = s.chat[s.chat.length - 1];
              const preview = lastTurn ? lastTurn.content.slice(0, 60) : "Empty";
              const isEditing = editingId === s.id;
              return (
                <View
                  key={s.id}
                  style={{
                    backgroundColor: active ? colors.accent : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 10,
                  }}
                >
                  {isEditing ? (
                    <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                      <TextInput
                        value={editTitle}
                        onChangeText={setEditTitle}
                        autoFocus
                        style={{
                          flex: 1,
                          color: colors.foreground,
                          backgroundColor: colors.input,
                          borderRadius: 8,
                          paddingHorizontal: 8,
                          paddingVertical: 6,
                          fontSize: 13,
                        }}
                      />
                      <Pressable
                        onPress={() => {
                          onRename(s.id, editTitle);
                          setEditingId(null);
                        }}
                      >
                        <Feather name="check" size={16} color={colors.success} />
                      </Pressable>
                      <Pressable onPress={() => setEditingId(null)}>
                        <Feather name="x" size={16} color={colors.mutedForeground} />
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable onPress={() => onSwitch(s.id)}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            flex: 1,
                            color: active ? colors.accentForeground : colors.foreground,
                            fontSize: 13,
                            fontFamily: "Inter_600SemiBold",
                          }}
                        >
                          {s.title}
                        </Text>
                        <Pressable
                          hitSlop={8}
                          onPress={() => {
                            setEditingId(s.id);
                            setEditTitle(s.title);
                          }}
                        >
                          <Feather name="edit-2" size={12} color={colors.mutedForeground} />
                        </Pressable>
                        <Pressable
                          hitSlop={8}
                          onPress={() =>
                            Alert.alert("Delete conversation", `Remove "${s.title}"?`, [
                              { text: "Cancel", style: "cancel" },
                              { text: "Delete", style: "destructive", onPress: () => onDelete(s.id) },
                            ])
                          }
                        >
                          <Feather name="trash-2" size={12} color={colors.destructive} />
                        </Pressable>
                      </View>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: colors.mutedForeground,
                          fontSize: 11,
                          marginTop: 2,
                        }}
                      >
                        {preview}
                      </Text>
                      <Text style={{ color: colors.mutedForeground, fontSize: 9, marginTop: 2 }}>
                        {new Date(s.lastMessageAt).toLocaleString()}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>
          <View style={{ padding: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Pressable
              onPress={() =>
                Alert.alert("Clear conversation", "Wipe messages in this thread?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Clear", style: "destructive", onPress: onClear },
                ])
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                borderColor: colors.border,
                borderWidth: 1,
                paddingVertical: 10,
                borderRadius: 10,
              }}
            >
              <Feather name="rotate-ccw" size={14} color={colors.mutedForeground} />
              <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium" }}>
                Clear current thread
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  verifyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  qBox: {
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
});
