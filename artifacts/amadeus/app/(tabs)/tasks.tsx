import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Modal, Pressable, ScrollView, Text, TextInput, View,
} from "react-native";

import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";
import { Difficulty, Task } from "@/lib/types";

const DIFFS: Difficulty[] = ["trivial", "easy", "medium", "hard", "epic"];

const DIFF_META: Record<Difficulty, { color: string; emoji: string; reward: number }> = {
  trivial: { color: "#6b7280", emoji: "○",  reward: 5  },
  easy:    { color: "#22c55e", emoji: "◉",  reward: 10 },
  medium:  { color: "#f59e0b", emoji: "◈",  reward: 20 },
  hard:    { color: "#ef4444", emoji: "◆",  reward: 40 },
  epic:    { color: "#a855f7", emoji: "⬟",  reward: 80 },
};

const STATUS_META: Record<string, { color: string; label: string }> = {
  open:      { color: "#6b7280", label: "OPEN" },
  verifying: { color: "#f59e0b", label: "VERIFYING..." },
  completed: { color: "#22c55e", label: "DONE" },
  failed:    { color: "#ef4444", label: "FAILED" },
};

export default function TasksScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    tasks, addTask, removeTask, beginRichVerification, failTask,
    missions, addMission, toggleMissionStep, removeMission,
    economy,
  } = useAmadeus();

  const [show, setShow] = useState<"task" | "mission" | null>(null);
  const [tab, setTab] = useState<"open" | "done" | "missions">("open");

  async function handleVerify(taskId: string) {
    await beginRichVerification(taskId);
    router.push("/verification-exam" as never);
  }

  const open = tasks.filter((t) => t.status === "open" || t.status === "verifying");
  const done = tasks.filter((t) => t.status === "completed" || t.status === "failed");
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const totalEarned = tasks.filter((t) => t.status === "completed").reduce((s, t) => s + t.reward, 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 100 }}>

      {/* Header */}
      <View style={{ padding: 20, paddingTop: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <View>
            <Text style={{ color: colors.foreground, fontSize: 26, fontFamily: "Inter_700Bold" }}>Quests</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 2 }}>
              Logged operations · {open.length} active
            </Text>
          </View>
          <Pressable
            onPress={() => setShow("task")}
            style={{ backgroundColor: colors.primary, borderRadius: 14, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10 }}
          >
            <Feather name="plus" size={18} color="#fff" />
            <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>New Quest</Text>
          </Pressable>
        </View>

        {/* Stats row */}
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
          <StatChip icon="check-circle" label="Completed" value={`${completedCount}`} color={colors.success} bg={colors.success + "15"} />
          <StatChip icon="zap" label="Earned" value={`${totalEarned}t`} color="#f59e0b" bg="#f59e0b15" />
          <StatChip icon="clock" label="Active" value={`${open.length}`} color={colors.primary} bg={colors.primary + "15"} />
          <Pressable
            onPress={() => router.push("/timer" as never)}
            style={{ flex: 1, backgroundColor: "#6366f115", borderRadius: 12, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderWidth: 1, borderColor: "#6366f130" }}
          >
            <Feather name="clock" size={16} color="#6366f1" />
            <Text style={{ color: "#6366f1", fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 2 }}>Timer</Text>
          </Pressable>
        </View>

        {/* Tabs */}
        <View style={{ flexDirection: "row", backgroundColor: colors.card, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: colors.border }}>
          {([["open", `Active (${open.length})`], ["done", `Done (${done.length})`], ["missions", `Missions (${missions.length})`]] as [typeof tab, string][]).map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={{ flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center", backgroundColor: tab === key ? colors.primary : "transparent" }}
            >
              <Text style={{ color: tab === key ? "#fff" : colors.mutedForeground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Active quests */}
      {tab === "open" && (
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          {open.length === 0 ? (
            <EmptyState icon="target" title="No active quests" hint="Tap 'New Quest' to log one. Kurisu is watching." />
          ) : (
            open.map((t) => (
              <TaskCard key={t.id} task={t}
                onVerify={() => handleVerify(t.id)}
                onFail={() => failTask(t.id)}
                onDelete={() => removeTask(t.id)}
                onTimer={() => router.push("/timer" as never)}
              />
            ))
          )}
        </View>
      )}

      {/* Completed/Failed */}
      {tab === "done" && (
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          {done.length === 0 ? (
            <EmptyState icon="archive" title="No history yet" hint="Completed and failed quests appear here." />
          ) : (
            done.map((t) => <DoneRow key={t.id} task={t} onDelete={() => removeTask(t.id)} />)
          )}
        </View>
      )}

      {/* Missions */}
      {tab === "missions" && (
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          <Pressable
            onPress={() => setShow("mission")}
            style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.border, borderStyle: "dashed", borderRadius: 14, padding: 14 }}
          >
            <Feather name="flag" size={18} color={colors.mutedForeground} />
            <Text style={{ color: colors.mutedForeground, fontSize: 15 }}>New Mission...</Text>
          </Pressable>
          {missions.length === 0 ? (
            <EmptyState icon="flag" title="No missions" hint="Multi-step long-arc objectives with divergence impact." />
          ) : (
            missions.map((m) => <MissionCard key={m.id} mission={m} onToggle={(sid) => toggleMissionStep(m.id, sid)} onDelete={() => removeMission(m.id)} />)
          )}
        </View>
      )}

      <NewTaskModal visible={show === "task"} onClose={() => setShow(null)} onSubmit={addTask} />
      <NewMissionModal visible={show === "mission"} onClose={() => setShow(null)} onSubmit={addMission} />
    </ScrollView>
  );
}

function StatChip({ icon, label, value, color, bg }: { icon: any; label: string; value: string; color: string; bg: string }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: bg, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderWidth: 1, borderColor: color + "30" }}>
      <Text style={{ color, fontSize: 16, fontFamily: "Inter_700Bold" }}>{value}</Text>
      <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

function TaskCard({ task, onVerify, onFail, onDelete, onTimer }: {
  task: Task; onVerify: () => void; onFail: () => void; onDelete: () => void; onTimer: () => void;
}) {
  const colors = useColors();
  const diff = DIFF_META[task.difficulty];
  const status = STATUS_META[task.status];
  const overdue = task.dueAt && Date.now() > task.dueAt && task.status === "open";

  return (
    <View style={{
      backgroundColor: colors.card, borderRadius: 16,
      borderWidth: 1, borderColor: overdue ? colors.destructive + "60" : colors.border,
      overflow: "hidden",
    }}>
      {/* Difficulty stripe */}
      <View style={{ height: 4, backgroundColor: diff.color }} />

      <View style={{ padding: 16, gap: 12 }}>
        {/* Title row */}
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
          <Text style={{ color: diff.color, fontSize: 18, marginTop: 1 }}>{diff.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 16, lineHeight: 22 }}>
              {task.title}
            </Text>
            {task.notes ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 4, lineHeight: 20 }}>
                {task.notes}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onDelete} style={{ padding: 4 }}>
            <Feather name="trash-2" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>

        {/* Meta tags */}
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <Tag text={task.difficulty.toUpperCase()} color={diff.color} />
          <Tag text={`+${task.reward}t`} color={colors.accentForeground} bg={colors.accent} />
          {task.status === "verifying" && <Tag text="VERIFYING" color="#f59e0b" />}
          {overdue && <Tag text="OVERDUE" color={colors.destructive} />}
          {task.dueAt && !overdue && (
            <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
              Due {new Date(task.dueAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
            </Text>
          )}
        </View>

        {/* Action buttons */}
        {task.status === "open" && (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              onPress={onVerify}
              style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="check" size={16} color="#fff" />
              <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>I Did It</Text>
            </Pressable>
            <Pressable
              onPress={onTimer}
              style={{ backgroundColor: "#6366f120", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#6366f130" }}
            >
              <Feather name="clock" size={18} color="#6366f1" />
            </Pressable>
            <Pressable
              onPress={() => onFail()}
              style={{ backgroundColor: colors.destructive + "15", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.destructive + "30" }}
            >
              <Feather name="x" size={18} color={colors.destructive} />
            </Pressable>
          </View>
        )}

        {task.status === "verifying" && (
          <View style={{ backgroundColor: "#f59e0b15", borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: "#f59e0b30" }}>
            <Feather name="loader" size={16} color="#f59e0b" />
            <Text style={{ color: "#f59e0b", fontSize: 14, fontFamily: "Inter_500Medium" }}>Kurisu is generating your exam...</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function Tag({ text, color, bg }: { text: string; color: string; bg?: string }) {
  return (
    <View style={{ backgroundColor: bg || color + "20", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={{ color, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>{text}</Text>
    </View>
  );
}

function DoneRow({ task, onDelete }: { task: Task; onDelete: () => void }) {
  const colors = useColors();
  const passed = task.status === "completed";
  const diff = DIFF_META[task.difficulty];
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Feather name={passed ? "check-circle" : "x-circle"} size={22} color={passed ? colors.success : colors.destructive} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 15 }}>{task.title}</Text>
        <Text style={{ color: diff.color, fontSize: 13, marginTop: 2 }}>{task.difficulty} · {passed ? `+${task.reward}t earned` : "penalty applied"}</Text>
      </View>
      <Pressable onPress={onDelete} style={{ padding: 8 }}>
        <Feather name="trash-2" size={15} color={colors.mutedForeground} />
      </Pressable>
    </View>
  );
}

function MissionCard({ mission, onToggle, onDelete }: {
  mission: { id: string; title: string; description: string; steps: { id: string; title: string; done: boolean }[]; reward: number };
  onToggle: (stepId: string) => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  const done = mission.steps.filter((s) => s.done).length;
  const total = mission.steps.length;
  const pct = total > 0 ? done / total : 0;
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: "hidden" }}>
      <View style={{ height: 3, backgroundColor: colors.border }}>
        <View style={{ height: 3, backgroundColor: "#a855f7", width: `${Math.round(pct * 100)}%` }} />
      </View>
      <View style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
          <Feather name="flag" size={18} color="#a855f7" style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 16 }}>{mission.title}</Text>
            {mission.description ? <Text style={{ color: colors.mutedForeground, fontSize: 14, marginTop: 2, lineHeight: 20 }}>{mission.description}</Text> : null}
          </View>
          <View style={{ backgroundColor: "#a855f720", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ color: "#a855f7", fontSize: 13, fontFamily: "Inter_600SemiBold" }}>+{mission.reward}t</Text>
          </View>
          <Pressable onPress={onDelete} style={{ padding: 4 }}>
            <Feather name="trash-2" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>

        {total > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{done}/{total} steps complete</Text>
            {mission.steps.map((s) => (
              <Pressable key={s.id} onPress={() => onToggle(s.id)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{
                  width: 22, height: 22, borderRadius: 6, borderWidth: 2,
                  borderColor: s.done ? colors.success : colors.border,
                  backgroundColor: s.done ? colors.success + "20" : "transparent",
                  alignItems: "center", justifyContent: "center",
                }}>
                  {s.done && <Feather name="check" size={12} color={colors.success} />}
                </View>
                <Text style={{ color: s.done ? colors.mutedForeground : colors.foreground, fontSize: 14, textDecorationLine: s.done ? "line-through" : "none", flex: 1 }}>
                  {s.title}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function EmptyState({ icon, title, hint }: { icon: any; title: string; hint?: string }) {
  const colors = useColors();
  return (
    <View style={{ alignItems: "center", gap: 10, paddingVertical: 48 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
        <Feather name={icon} size={26} color={colors.mutedForeground} />
      </View>
      <Text style={{ color: colors.foreground, fontSize: 17, fontFamily: "Inter_600SemiBold" }}>{title}</Text>
      {hint && <Text style={{ color: colors.mutedForeground, fontSize: 14, textAlign: "center", lineHeight: 20, paddingHorizontal: 32 }}>{hint}</Text>}
    </View>
  );
}

function NewTaskModal({ visible, onClose, onSubmit }: {
  visible: boolean; onClose: () => void;
  onSubmit: (t: { title: string; notes?: string; difficulty: Difficulty; reward: number; dueAt?: number }) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [diff, setDiff] = useState<Difficulty>("medium");
  const [hours, setHours] = useState("");

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), notes: notes.trim() || undefined, difficulty: diff, reward: 0, dueAt: hours ? Date.now() + Number(hours) * 3_600_000 : undefined });
    setTitle(""); setNotes(""); setDiff("medium"); setHours("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 24, gap: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>Log Quest</Text>
          <Pressable onPress={onClose} style={{ padding: 4 }}><Feather name="x" size={24} color={colors.foreground} /></Pressable>
        </View>

        <FormInput label="Quest Title" value={title} onChangeText={setTitle} placeholder="What must be done, Desh?" />
        <FormInput label="Notes / Context" value={notes} onChangeText={setNotes} multiline placeholder="Scope, criteria, evidence..." />

        <View>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 10 }}>DIFFICULTY</Text>
          <View style={{ gap: 8 }}>
            {DIFFS.map((d) => {
              const m = DIFF_META[d];
              const active = diff === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => setDiff(d)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: active ? m.color + "20" : colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: active ? m.color : colors.border }}
                >
                  <Text style={{ color: m.color, fontSize: 20 }}>{m.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>{d.charAt(0).toUpperCase() + d.slice(1)}</Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>+{m.reward} tokens reward</Text>
                  </View>
                  {active && <Feather name="check-circle" size={20} color={m.color} />}
                </Pressable>
              );
            })}
          </View>
        </View>

        <FormInput label="Due in (hours, optional)" value={hours} onChangeText={setHours} keyboardType="numeric" placeholder="e.g. 6" />

        <Pressable onPress={submit} style={{ backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 }}>Log Quest</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

function NewMissionModal({ visible, onClose, onSubmit }: {
  visible: boolean; onClose: () => void;
  onSubmit: (m: { title: string; description: string; steps: { id: string; title: string; done: boolean }[]; reward: number }) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [stepsText, setStepsText] = useState("");
  const [reward, setReward] = useState("100");

  const submit = () => {
    if (!title.trim()) return;
    const steps = stepsText.split("\n").map((s) => s.trim()).filter(Boolean).map((t, i) => ({ id: `s${i}_${Date.now().toString(36)}`, title: t, done: false }));
    onSubmit({ title: title.trim(), description: desc.trim(), steps, reward: Number(reward) || 50 });
    setTitle(""); setDesc(""); setStepsText(""); setReward("100");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 24, gap: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>New Mission</Text>
          <Pressable onPress={onClose} style={{ padding: 4 }}><Feather name="x" size={24} color={colors.foreground} /></Pressable>
        </View>
        <FormInput label="Title" value={title} onChangeText={setTitle} placeholder="Operation codename" />
        <FormInput label="Description" value={desc} onChangeText={setDesc} multiline placeholder="What is at stake?" />
        <FormInput label="Steps (one per line)" value={stepsText} onChangeText={setStepsText} multiline placeholder={"Research phase\nDraft prototype\nTest & verify"} />
        <FormInput label="Reward (tokens)" value={reward} onChangeText={setReward} keyboardType="numeric" />
        <Pressable onPress={submit} style={{ backgroundColor: "#a855f7", borderRadius: 14, paddingVertical: 16, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 }}>Commit Mission</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

function FormInput({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_500Medium" }}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.mutedForeground}
        style={{
          backgroundColor: colors.card, borderRadius: 12, color: colors.foreground,
          paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, lineHeight: 22,
          borderWidth: 1, borderColor: colors.border, textAlignVertical: props.multiline ? "top" : undefined,
          minHeight: props.multiline ? 90 : undefined,
        }}
        {...props}
      />
    </View>
  );
}
