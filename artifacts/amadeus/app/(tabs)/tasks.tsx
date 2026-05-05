import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Card, Empty, FieldInput, Pill, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { Difficulty, Task } from "@/lib/types";

const DIFFS: Difficulty[] = ["trivial", "easy", "medium", "hard", "epic"];

export default function TasksScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    tasks, addTask, removeTask, beginRichVerification, failTask,
    missions, addMission, toggleMissionStep, removeMission,
  } = useAmadeus();

  async function handleVerify(taskId: string) {
    await beginRichVerification(taskId);
    router.push("/verification-exam" as never);
  }
  const [show, setShow] = useState<"task" | "mission" | null>(null);
  const [tab, setTab] = useState<"open" | "done" | "missions">("open");

  const open = tasks.filter((t) => t.status === "open" || t.status === "verifying");
  const done = tasks.filter((t) => t.status === "completed" || t.status === "failed");

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      <SectionHeader
        title="Quests & Missions"
        subtitle="Logged operations awaiting your effort."
        right={
          <View style={{ flexDirection: "row", gap: 8 }}>
            <PrimaryButton label="New" icon="plus" onPress={() => setShow("task")} />
          </View>
        }
      />

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        <Pill label={`Open · ${open.length}`} onPress={() => setTab("open")} active={tab === "open"} />
        <Pill label={`Closed · ${done.length}`} onPress={() => setTab("done")} active={tab === "done"} />
        <Pill label={`Missions · ${missions.length}`} onPress={() => setTab("missions")} active={tab === "missions"} />
      </View>

      {tab === "open" && (
        <View style={{ gap: 10 }}>
          {open.length === 0 ? (
            <Empty title="No active quests" hint="Tap New to log one. Kurisu is watching." icon="target" />
          ) : (
            open.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                onVerify={() => handleVerify(t.id)}
                onFail={() => failTask(t.id)}
                onDelete={() => removeTask(t.id)}
              />
            ))
          )}
        </View>
      )}

      {tab === "done" && (
        <View style={{ gap: 10 }}>
          {done.length === 0 ? (
            <Empty title="No history yet" icon="archive" />
          ) : (
            done.map((t) => (
              <Card key={t.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Feather
                    name={t.status === "completed" ? "check-circle" : "x-circle"}
                    size={18}
                    color={t.status === "completed" ? colors.success : colors.destructive}
                  />
                  <Text style={{ color: colors.foreground, flex: 1, fontFamily: "Inter_500Medium" }}>
                    {t.title}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
                    {t.status === "completed" ? `+${t.reward}` : `-${t.reward}`}
                  </Text>
                  <Pressable onPress={() => removeTask(t.id)}>
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </Pressable>
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "missions" && (
        <View style={{ gap: 10 }}>
          <PrimaryButton label="New mission" icon="flag" onPress={() => setShow("mission")} variant="ghost" />
          {missions.length === 0 ? (
            <Empty title="No missions" hint="Multi-step long-arc objectives." icon="flag" />
          ) : (
            missions.map((m) => (
              <Card key={m.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
                    {m.title}
                  </Text>
                  <Text style={{ color: colors.primary, fontSize: 11 }}>+{m.reward}</Text>
                  <Pressable onPress={() => removeMission(m.id)}>
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </Pressable>
                </View>
                {m.description ? (
                  <Text style={{ color: colors.mutedForeground, marginTop: 4, fontSize: 12 }}>
                    {m.description}
                  </Text>
                ) : null}
                <View style={{ marginTop: 10, gap: 6 }}>
                  {m.steps.map((s) => (
                    <Pressable
                      key={s.id}
                      onPress={() => toggleMissionStep(m.id, s.id)}
                      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                    >
                      <Feather
                        name={s.done ? "check-square" : "square"}
                        size={16}
                        color={s.done ? colors.success : colors.mutedForeground}
                      />
                      <Text
                        style={{
                          color: s.done ? colors.mutedForeground : colors.foreground,
                          textDecorationLine: s.done ? "line-through" : "none",
                          fontSize: 13,
                          flex: 1,
                        }}
                      >
                        {s.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      <NewTaskModal visible={show === "task"} onClose={() => setShow(null)} onSubmit={addTask} />
      <NewMissionModal visible={show === "mission"} onClose={() => setShow(null)} onSubmit={addMission} />
    </ScrollView>
  );
}

function TaskRow({
  task,
  onVerify,
  onFail,
  onDelete,
}: {
  task: Task;
  onVerify: () => void;
  onFail: () => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
            {task.title}
          </Text>
          {task.notes ? (
            <Text style={{ color: colors.mutedForeground, marginTop: 2, fontSize: 12 }}>
              {task.notes}
            </Text>
          ) : null}
          <View style={{ flexDirection: "row", gap: 6, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: colors.secondary,
              }}
            >
              <Text style={{ color: colors.foreground, fontSize: 10 }}>{task.difficulty.toUpperCase()}</Text>
            </View>
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: colors.accent,
              }}
            >
              <Text style={{ color: colors.accentForeground, fontSize: 10 }}>+{task.reward} TKN</Text>
            </View>
            {task.dueAt ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
                due {new Date(task.dueAt).toLocaleString()}
              </Text>
            ) : null}
            {task.status === "verifying" ? (
              <Text style={{ color: colors.warning, fontSize: 11 }}>VERIFYING</Text>
            ) : null}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="I did it" icon="check" onPress={onVerify} />
        </View>
        <PrimaryButton label="Failed" icon="x" onPress={onFail} variant="ghost" />
        <Pressable onPress={onDelete} style={{ padding: 12 }}>
          <Feather name="trash-2" size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </Card>
  );
}

function NewTaskModal({
  visible, onClose, onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (t: { title: string; notes?: string; difficulty: Difficulty; reward: number; dueAt?: number }) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [diff, setDiff] = useState<Difficulty>("medium");
  const [hours, setHours] = useState("");

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      notes: notes.trim() || undefined,
      difficulty: diff,
      reward: 0,
      dueAt: hours ? Date.now() + Number(hours) * 3_600_000 : undefined,
    });
    setTitle(""); setNotes(""); setDiff("medium"); setHours("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>
            Log Quest
          </Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        <FieldInput label="Title" value={title} onChangeText={setTitle} placeholder="Operation name" />
        <FieldInput label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Context, criteria, anything" />
        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6, marginBottom: 6 }}>
            DIFFICULTY
          </Text>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {DIFFS.map((d) => (
              <Pill key={d} label={d} active={diff === d} onPress={() => setDiff(d)} />
            ))}
          </View>
        </View>
        <FieldInput label="Due in (hours, optional)" value={hours} onChangeText={setHours} keyboardType="numeric" placeholder="e.g. 6" />
        <PrimaryButton label="Log it" icon="plus" onPress={submit} />
      </View>
    </Modal>
  );
}

function NewMissionModal({
  visible, onClose, onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (m: { title: string; description: string; steps: { id: string; title: string; done: boolean }[]; reward: number }) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [stepsText, setStepsText] = useState("");
  const [reward, setReward] = useState("100");

  const submit = () => {
    if (!title.trim()) return;
    const steps = stepsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((t, i) => ({ id: `s${i}_${Date.now().toString(36)}`, title: t, done: false }));
    onSubmit({ title: title.trim(), description: desc.trim(), steps, reward: Number(reward) || 50 });
    setTitle(""); setDesc(""); setStepsText(""); setReward("100");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>
            New Mission
          </Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        <FieldInput label="Title" value={title} onChangeText={setTitle} />
        <FieldInput label="Description" value={desc} onChangeText={setDesc} multiline />
        <FieldInput label="Steps (one per line)" value={stepsText} onChangeText={setStepsText} multiline placeholder={"Outline the chapter\nDraft prose\nEdit"} />
        <FieldInput label="Reward (tokens)" value={reward} onChangeText={setReward} keyboardType="numeric" />
        <PrimaryButton label="Commit mission" icon="flag" onPress={submit} />
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({});
