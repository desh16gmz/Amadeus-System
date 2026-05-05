import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import type {
  VQ_FillBlank,
  VQ_MatchPairs,
  VQ_MCQ,
  VQ_OrderSequence,
  VQ_TrueFalseFire,
  VQ_CustomAnswer,
  VerificationQuestion,
} from "@/lib/types";

export default function VerificationExamScreen() {
  const colors = useColors();
  const router = useRouter();
  const { richVerification, answerRichQuestion, cancelRichVerification } = useAmadeus();

  const [userAnswer, setUserAnswer] = useState<unknown>(null);
  const [submitted, setSubmitted] = useState(false);
  const [pointsFeedback, setPointsFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!richVerification) router.replace("/");
  }, [richVerification]);

  useEffect(() => {
    setUserAnswer(null);
    setSubmitted(false);
    setPointsFeedback(null);
  }, [richVerification?.currentQuestion]);

  if (!richVerification) return null;

  const { questions, currentQuestion, totalPoints, earnedPoints, state, score, verdict, comment, taskTitle } = richVerification;

  if (state === "analyzing") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Text style={{ fontSize: 48 }}>🔬</Text>
        <Text style={{ color: colors.primary, fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: 1 }}>ANALYZING</Text>
        <Text style={{ color: colors.mutedForeground, textAlign: "center" }}>
          Kurisu is generating your verification exam for{"\n"}"{taskTitle}"
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>30-second integrity buffer...</Text>
      </View>
    );
  }

  if (state === "judging") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Text style={{ fontSize: 48 }}>⏳</Text>
        <Text style={{ color: colors.primary, fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: 1 }}>JUDGING</Text>
        <Text style={{ color: colors.mutedForeground }}>Computing your final score...</Text>
      </View>
    );
  }

  if (state === "done") {
    const passed = verdict === "pass";
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", gap: 20, padding: 24 }}>
        <Text style={{ fontSize: 64 }}>{passed ? (score! >= 90 ? "🌟" : "✅") : "❌"}</Text>
        <Text style={{ color: passed ? colors.success : colors.destructive, fontSize: 28, fontFamily: "Inter_700Bold" }}>
          {score}%
        </Text>
        <Text style={{ color: passed ? colors.success : colors.destructive, fontSize: 16, fontFamily: "Inter_600SemiBold" }}>
          {verdict?.toUpperCase()} — {earnedPoints}/{totalPoints} pts
        </Text>
        <Text style={{ color: colors.foreground, textAlign: "center", fontSize: 14, lineHeight: 22, fontStyle: "italic" }}>
          "{comment}"
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={{ backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 14 }}
        >
          <Text style={{ color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }}>Return to Operations</Text>
        </Pressable>
      </View>
    );
  }

  const q = questions[currentQuestion];
  if (!q) return null;

  const progress = (currentQuestion / questions.length) * 100;
  const canSubmit = userAnswer !== null && userAnswer !== "" && (Array.isArray(userAnswer) ? userAnswer.length > 0 : true);

  async function submitAnswer() {
    if (!canSubmit) return;
    setSubmitted(true);
    await answerRichQuestion(userAnswer);
  }

  function renderQuestion() {
    switch (q.type) {
      case "mcq": return <MCQView q={q as VQ_MCQ} onSelect={setUserAnswer} selected={userAnswer as number | null} />;
      case "fill_blank": return <FillBlankView q={q as VQ_FillBlank} value={userAnswer as string ?? ""} onChange={setUserAnswer} />;
      case "order_sequence": return <OrderSequenceView q={q as VQ_OrderSequence} order={userAnswer as number[] ?? []} onChange={setUserAnswer} />;
      case "true_false_fire": return <TrueFalseView q={q as VQ_TrueFalseFire} answers={userAnswer as boolean[] ?? []} onChange={setUserAnswer} />;
      case "custom_answer": return <CustomAnswerView q={q as VQ_CustomAnswer} value={userAnswer as string ?? ""} onChange={setUserAnswer} />;
      case "match_pairs": return <MatchPairsView q={q as VQ_MatchPairs} pairs={userAnswer as number[] ?? []} onChange={setUserAnswer} />;
      default: return null;
    }
  }

  const typeLabel: Record<string, string> = {
    mcq: "MULTIPLE CHOICE", fill_blank: "FILL IN THE BLANK",
    order_sequence: "SEQUENCING", true_false_fire: "RAPID FIRE",
    custom_answer: "OPEN ANSWER", match_pairs: "MATCH PAIRS",
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.8 }}>
            Q{currentQuestion + 1}/{questions.length} · {earnedPoints}/{totalPoints} pts
          </Text>
          <Pressable onPress={() => Alert.alert("Cancel exam?", "Progress will be lost.", [
            { text: "Stay", style: "cancel" },
            { text: "Cancel", style: "destructive", onPress: () => { cancelRichVerification(); router.back(); } },
          ])}>
            <Feather name="x" size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <View style={{ height: 4, backgroundColor: colors.border, borderRadius: 2 }}>
          <View style={{ height: 4, backgroundColor: colors.primary, borderRadius: 2, width: `${progress}%` }} />
        </View>
        <Text style={{ color: colors.primary, fontSize: 10, letterSpacing: 1, marginTop: 6 }}>
          {typeLabel[q.type]} · {q.points} pts
        </Text>
        <Text style={{ color: colors.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold", marginTop: 4 }}>
          {taskTitle}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {renderQuestion()}
      </ScrollView>

      {/* Submit button */}
      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
        <Pressable
          onPress={submitAnswer}
          disabled={!canSubmit || submitted}
          style={{
            backgroundColor: canSubmit && !submitted ? colors.primary : colors.border,
            borderRadius: 14, paddingVertical: 16, alignItems: "center",
          }}
        >
          <Text style={{ color: canSubmit && !submitted ? colors.primaryForeground : colors.mutedForeground, fontFamily: "Inter_600SemiBold", fontSize: 16 }}>
            {submitted ? "Submitting..." : currentQuestion === questions.length - 1 ? "Submit Final Answer" : "Next Question"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function MCQView({ q, onSelect, selected }: { q: VQ_MCQ; onSelect: (v: number) => void; selected: number | null }) {
  const colors = useColors();
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_600SemiBold", lineHeight: 26, marginBottom: 8 }}>
        {q.question}
      </Text>
      {q.options.map((opt, i) => (
        <Pressable
          key={i}
          onPress={() => onSelect(i)}
          style={{
            backgroundColor: selected === i ? colors.primary + "20" : colors.card,
            borderColor: selected === i ? colors.primary : colors.border,
            borderWidth: selected === i ? 2 : 1,
            borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
          }}
        >
          <View style={{
            width: 24, height: 24, borderRadius: 12,
            backgroundColor: selected === i ? colors.primary : "transparent",
            borderWidth: selected === i ? 0 : 1.5, borderColor: colors.mutedForeground,
            alignItems: "center", justifyContent: "center",
          }}>
            {selected === i && <Feather name="check" size={14} color={colors.primaryForeground} />}
          </View>
          <Text style={{ color: colors.foreground, fontSize: 14, flex: 1 }}>{opt}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function FillBlankView({ q, value, onChange }: { q: VQ_FillBlank; value: string; onChange: (v: string) => void }) {
  const colors = useColors();
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 13, textAlign: "center" }}>
        Fill in the blank to complete the statement.
      </Text>
      <View style={{ backgroundColor: colors.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.border }}>
        <Text style={{ color: colors.foreground, fontSize: 16, lineHeight: 26, flexWrap: "wrap" }}>
          {q.sentenceBefore}{" "}
          <View style={{ borderBottomWidth: 2, borderBottomColor: colors.primary, minWidth: 80 }}>
            <TextInput
              value={value}
              onChangeText={onChange}
              placeholder="___"
              placeholderTextColor={colors.mutedForeground}
              style={{ color: colors.primary, fontSize: 16, fontFamily: "Inter_600SemiBold", textAlign: "center", padding: 2 }}
              autoCapitalize="none"
            />
          </View>
          {" "}{q.sentenceAfter}
        </Text>
      </View>
    </View>
  );
}

function OrderSequenceView({ q, order, onChange }: { q: VQ_OrderSequence; order: number[]; onChange: (v: number[]) => void }) {
  const colors = useColors();
  const [arranged, setArranged] = useState<number[]>(() => q.items.map((_, i) => i));

  function moveUp(idx: number) {
    if (idx === 0) return;
    const next = [...arranged];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    setArranged(next);
    onChange(next);
  }
  function moveDown(idx: number) {
    if (idx === arranged.length - 1) return;
    const next = [...arranged];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    setArranged(next);
    onChange(next);
  }

  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: colors.foreground, fontSize: 17, fontFamily: "Inter_600SemiBold", marginBottom: 4 }}>{q.prompt}</Text>
      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Tap arrows to reorder into correct sequence.</Text>
      {arranged.map((itemIdx, pos) => (
        <View key={itemIdx} style={{
          backgroundColor: colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border,
          flexDirection: "row", alignItems: "center", gap: 10,
        }}>
          <Text style={{ color: colors.primary, fontSize: 18, fontFamily: "Inter_700Bold", minWidth: 28 }}>{pos + 1}.</Text>
          <Text style={{ color: colors.foreground, fontSize: 14, flex: 1 }}>{q.items[itemIdx]}</Text>
          <View style={{ gap: 4 }}>
            <Pressable onPress={() => moveUp(pos)} style={{ padding: 4 }}>
              <Feather name="chevron-up" size={18} color={pos === 0 ? colors.border : colors.foreground} />
            </Pressable>
            <Pressable onPress={() => moveDown(pos)} style={{ padding: 4 }}>
              <Feather name="chevron-down" size={18} color={pos === arranged.length - 1 ? colors.border : colors.foreground} />
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

function TrueFalseView({ q, answers, onChange }: { q: VQ_TrueFalseFire; answers: boolean[]; onChange: (v: boolean[]) => void }) {
  const colors = useColors();
  const [remaining, setRemaining] = useState(q.timeLimit);
  const [current, setCurrent] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<boolean[]>([]);

  useEffect(() => {
    if (remaining <= 0 || current >= q.statements.length) return;
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining, current]);

  function answer(v: boolean) {
    if (current >= q.statements.length) return;
    const next = [...localAnswers, v];
    setLocalAnswers(next);
    onChange(next);
    if (current + 1 < q.statements.length) setCurrent((c) => c + 1);
  }

  const stmt = q.statements[current];
  const done = current >= q.statements.length || localAnswers.length >= q.statements.length;

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
          Statement {Math.min(current + 1, q.statements.length)}/{q.statements.length}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Feather name="clock" size={14} color={remaining < 15 ? colors.destructive : colors.mutedForeground} />
          <Text style={{ color: remaining < 15 ? colors.destructive : colors.mutedForeground, fontFamily: "Inter_600SemiBold" }}>
            {remaining}s
          </Text>
        </View>
      </View>

      {done ? (
        <View style={{ alignItems: "center", gap: 12, paddingVertical: 20 }}>
          <Text style={{ fontSize: 40 }}>✅</Text>
          <Text style={{ color: colors.foreground, fontSize: 16, fontFamily: "Inter_600SemiBold" }}>
            {localAnswers.length}/{q.statements.length} answered
          </Text>
          <Text style={{ color: colors.mutedForeground }}>Press Next to continue.</Text>
        </View>
      ) : (
        <>
          <View style={{ backgroundColor: colors.card, borderRadius: 14, padding: 20, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.foreground, fontSize: 18, lineHeight: 28, textAlign: "center" }}>
              {stmt?.text}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Pressable
              onPress={() => answer(true)}
              style={{ flex: 1, backgroundColor: "#16a34a20", borderRadius: 14, paddingVertical: 20, alignItems: "center", borderWidth: 2, borderColor: "#16a34a" }}
            >
              <Text style={{ fontSize: 28 }}>✓</Text>
              <Text style={{ color: "#16a34a", fontFamily: "Inter_700Bold", fontSize: 16 }}>TRUE</Text>
            </Pressable>
            <Pressable
              onPress={() => answer(false)}
              style={{ flex: 1, backgroundColor: "#dc262620", borderRadius: 14, paddingVertical: 20, alignItems: "center", borderWidth: 2, borderColor: "#dc2626" }}
            >
              <Text style={{ fontSize: 28 }}>✗</Text>
              <Text style={{ color: "#dc2626", fontFamily: "Inter_700Bold", fontSize: 16 }}>FALSE</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function CustomAnswerView({ q, value, onChange }: { q: VQ_CustomAnswer; value: string; onChange: (v: string) => void }) {
  const colors = useColors();
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_600SemiBold", lineHeight: 26 }}>
        {q.question}
      </Text>
      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
        Minimum {q.minWords} words. AI-graded by Kurisu.
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline
        placeholder="Write your answer here..."
        placeholderTextColor={colors.mutedForeground}
        style={{
          backgroundColor: colors.card, borderRadius: 12, color: colors.foreground,
          padding: 16, fontSize: 14, lineHeight: 22, minHeight: 120,
          borderWidth: 1, borderColor: words >= q.minWords ? colors.primary : colors.border,
          textAlignVertical: "top",
        }}
      />
      <Text style={{ color: words >= q.minWords ? colors.success : colors.mutedForeground, fontSize: 12, textAlign: "right" }}>
        {words}/{q.minWords} words
      </Text>
    </View>
  );
}

function MatchPairsView({ q, pairs, onChange }: { q: VQ_MatchPairs; pairs: number[]; onChange: (v: number[]) => void }) {
  const colors = useColors();
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<(number | null)[]>(Array(q.leftItems.length).fill(null));

  function selectLeft(i: number) {
    setSelectedLeft(i);
  }

  function selectRight(j: number) {
    if (selectedLeft === null) return;
    const next = [...matched];
    next[selectedLeft] = j;
    setMatched(next);
    onChange(next.map((v) => v ?? -1));
    setSelectedLeft(null);
  }

  const matchedRights = new Set(matched.filter((v) => v !== null) as number[]);

  return (
    <View style={{ gap: 12 }}>
      <Text style={{ color: colors.foreground, fontSize: 17, fontFamily: "Inter_600SemiBold" }}>{q.prompt}</Text>
      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Tap a left item then tap its match on the right.</Text>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1, gap: 8 }}>
          {q.leftItems.map((item, i) => (
            <Pressable
              key={i}
              onPress={() => selectLeft(i)}
              style={{
                backgroundColor: selectedLeft === i ? colors.primary + "30" : colors.card,
                borderColor: matched[i] !== null ? colors.success : selectedLeft === i ? colors.primary : colors.border,
                borderWidth: selectedLeft === i || matched[i] !== null ? 2 : 1,
                borderRadius: 10, padding: 10, alignItems: "center",
              }}
            >
              <Text style={{ color: colors.foreground, fontSize: 13 }}>{item}</Text>
              {matched[i] !== null && (
                <Text style={{ color: colors.success, fontSize: 10 }}>→ {q.rightItems[matched[i]!]}</Text>
              )}
            </Pressable>
          ))}
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          {q.rightItems.map((item, j) => (
            <Pressable
              key={j}
              onPress={() => selectRight(j)}
              style={{
                backgroundColor: matchedRights.has(j) ? colors.success + "20" : colors.card,
                borderColor: matchedRights.has(j) ? colors.success : colors.border,
                borderWidth: matchedRights.has(j) ? 2 : 1,
                borderRadius: 10, padding: 10, alignItems: "center",
                opacity: matchedRights.has(j) ? 0.7 : 1,
              }}
            >
              <Text style={{ color: colors.foreground, fontSize: 13 }}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
