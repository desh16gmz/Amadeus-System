import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  } = useAmadeus();
  const [input, setInput] = useState("");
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
    ({ item }: { item: ChatTurn }) => <Bubble turn={item} />,
    []
  );

  const verifyingQuestion =
    verification && verification.state === "questions"
      ? verification.questions[verification.answers.length]
      : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "padding"}
      keyboardVerticalOffset={50}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={[styles.statusBar, { borderBottomColor: colors.border }]}>
        <View style={[styles.dot, { backgroundColor: isStreaming ? colors.primary : colors.success }]} />
        <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium" }}>
          {isStreaming
            ? `LINK · ${activeProvider?.toUpperCase() || "ROUTING"}`
            : `STANDBY · MODE ${mode.toUpperCase()}`}
        </Text>
        <View style={{ flex: 1 }} />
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
                AMADEUS online. Configure a provider in the Hub if you haven't.{"\n"}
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
          placeholder={
            verifyingQuestion
              ? "Answer the question..."
              : "Speak, Desh."
          }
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
    </KeyboardAvoidingView>
  );
}

function Bubble({ turn }: { turn: ChatTurn }) {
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
    <View style={{ alignItems: isUser ? "flex-end" : "flex-start" }}>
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
        <Text
          style={{
            color: isUser ? colors.primaryForeground : colors.foreground,
            fontSize: 14,
            lineHeight: 20,
            fontFamily: "Inter_400Regular",
          }}
        >
          {turn.content || (turn.pending ? "..." : "")}
        </Text>
        {turn.provider ? (
          <Text style={{ color: colors.mutedForeground, fontSize: 9, marginTop: 4 }}>
            via {turn.provider}
          </Text>
        ) : null}
      </View>
    </View>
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
