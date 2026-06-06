import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { Plus, CheckCircle, XCircle, Clock, Trash2, Shield, Zap, ChevronDown, ChevronUp } from "lucide-react";
import type { Difficulty, Task } from "@/lib/types";

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  trivial: "text-gray-400 border-gray-700",
  easy: "text-green-400 border-green-800",
  medium: "text-yellow-400 border-yellow-800",
  hard: "text-orange-400 border-orange-800",
  epic: "text-purple-400 border-purple-800",
};

const DIFFICULTY_REWARD: Record<Difficulty, number> = {
  trivial: 5, easy: 10, medium: 20, hard: 40, epic: 80,
};

export function TasksPage() {
  const { tasks, addTask, removeTask, failTask, beginRichVerification, richVerification } = useAmadeus();
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "completed" | "failed">("all");
  const [form, setForm] = useState({ title: "", notes: "", difficulty: "medium" as Difficulty, dueAt: "" });

  const filtered = tasks.filter((t) => filter === "all" || t.status === filter);

  const submit = () => {
    if (!form.title.trim()) return;
    addTask({
      title: form.title.trim(),
      notes: form.notes.trim() || undefined,
      difficulty: form.difficulty,
      reward: DIFFICULTY_REWARD[form.difficulty],
      dueAt: form.dueAt ? new Date(form.dueAt).getTime() : undefined,
    });
    setForm({ title: "", notes: "", difficulty: "medium", dueAt: "" });
    setShowAdd(false);
  };

  const isVerifying = richVerification !== null;

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[hsl(var(--border))] sticky top-0 bg-[hsl(var(--background)/0.95)] backdrop-blur z-10">
        <div>
          <h1 className="font-bold text-lg">Tasks</h1>
          <div className="text-xs text-[hsl(var(--muted-foreground))]">
            {tasks.filter((t) => t.status === "open").length} open · {tasks.filter((t) => t.status === "completed").length} completed
          </div>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm hover:opacity-90 transition-opacity"
        >
          <Plus size={16} /> New
        </button>
      </div>

      {/* Rich verification overlay */}
      {isVerifying && (
        <div className="mx-4 mt-4 p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--primary)/0.3)] glow-cyan">
          <div className="text-[hsl(var(--primary))] font-mono text-sm mb-1">VERIFICATION IN PROGRESS</div>
          <div className="text-xs text-[hsl(var(--muted-foreground))]">{richVerification.taskTitle}</div>
          {richVerification.state === "analyzing" && (
            <div className="text-xs text-[hsl(var(--muted-foreground))] animate-pulse mt-2">Generating exam…</div>
          )}
          {richVerification.state === "questions" && (
            <RichVerificationExam />
          )}
          {richVerification.state === "done" && (
            <div className="mt-2 text-center">
              <div className={`text-2xl font-bold ${richVerification.verdict === "pass" ? "text-green-400" : "text-red-400"}`}>
                {richVerification.score}% — {richVerification.verdict?.toUpperCase()}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">{richVerification.comment}</div>
            </div>
          )}
        </div>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="mx-4 mt-4 p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-sm font-semibold mb-3">New Task</div>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Task title"
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
          />
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Notes (optional)"
            rows={2}
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-[hsl(var(--primary)/0.5)] resize-none"
          />
          <div className="flex gap-2 mb-3">
            {(["trivial","easy","medium","hard","epic"] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => setForm({ ...form, difficulty: d })}
                className={`flex-1 py-1 rounded text-xs border transition-colors ${form.difficulty === d ? DIFFICULTY_COLORS[d] + " bg-white/5" : "border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]"}`}
              >{d}</button>
            ))}
          </div>
          <input
            type="datetime-local"
            value={form.dueAt}
            onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
          />
          <div className="flex gap-2">
            <button onClick={submit} className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm hover:opacity-90">
              Add Task (+{DIFFICULTY_REWARD[form.difficulty]}t)
            </button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 px-4 pt-4 pb-2">
        {(["all","open","completed","failed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-xs transition-colors ${filter === f ? "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.3)]" : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"}`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Task list */}
      <div className="px-4 pb-4 space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-16 text-[hsl(var(--muted-foreground))] text-sm">
            No tasks here. Add one above.
          </div>
        )}
        {filtered.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onVerify={() => beginRichVerification(task.id)}
            onFail={() => failTask(task.id)}
            onDelete={() => removeTask(task.id)}
            disabled={isVerifying}
          />
        ))}
      </div>
    </div>
  );
}

function TaskCard({ task, onVerify, onFail, onDelete, disabled }: { task: Task; onVerify: () => void; onFail: () => void; onDelete: () => void; disabled: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const overdue = task.dueAt && task.dueAt < Date.now() && task.status === "open";

  return (
    <div className={`p-4 rounded-xl bg-[hsl(var(--card))] border transition-colors ${overdue ? "border-red-800/50" : "border-[hsl(var(--border))]"}`}>
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 text-sm ${DIFFICULTY_COLORS[task.difficulty]}`}>
          {task.status === "completed" ? <CheckCircle size={16} className="text-green-400" /> :
           task.status === "failed" ? <XCircle size={16} className="text-red-400" /> :
           task.status === "verifying" ? <Clock size={16} className="text-[hsl(var(--primary))] animate-spin" /> :
           <div className="w-4 h-4 rounded-full border-2 border-current" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`font-medium text-sm ${task.status === "completed" ? "line-through text-[hsl(var(--muted-foreground))]" : ""}`}>
              {task.title}
            </span>
            {overdue && <span className="text-[10px] text-red-400 font-mono">OVERDUE</span>}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-[10px] border rounded px-1.5 py-0.5 ${DIFFICULTY_COLORS[task.difficulty]}`}>{task.difficulty}</span>
            <span className="text-[10px] text-amber-400 font-mono">+{task.reward}t</span>
            {task.dueAt && <span className="text-[10px] text-[hsl(var(--muted-foreground))]">{new Date(task.dueAt).toLocaleDateString()}</span>}
          </div>
          {task.notes && expanded && (
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-2 whitespace-pre-wrap">{task.notes}</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {task.notes && (
            <button onClick={() => setExpanded((v) => !v)} className="p-1 text-[hsl(var(--muted-foreground))]">
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
          <button onClick={onDelete} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-red-400">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      {task.status === "open" && !disabled && (
        <div className="flex gap-2 mt-3">
          <button
            onClick={onVerify}
            className="flex-1 py-1.5 rounded-lg bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] text-xs border border-[hsl(var(--primary)/0.3)] hover:bg-[hsl(var(--primary)/0.25)] flex items-center justify-center gap-1"
          >
            <Shield size={12} /> Verify
          </button>
          <button
            onClick={onFail}
            className="flex-1 py-1.5 rounded-lg bg-red-950/30 text-red-400 text-xs border border-red-800/30 hover:bg-red-900/30 flex items-center justify-center gap-1"
          >
            <XCircle size={12} /> Fail
          </button>
        </div>
      )}
    </div>
  );
}

function RichVerificationExam() {
  const { richVerification, answerRichQuestion, cancelRichVerification } = useAmadeus();
  const [selected, setSelected] = useState<unknown>(null);
  if (!richVerification || richVerification.state !== "questions") return null;
  const q = richVerification.questions[richVerification.currentQuestion];
  if (!q) return null;

  return (
    <div className="mt-3">
      <div className="text-xs text-[hsl(var(--muted-foreground))] font-mono mb-2">
        Q{richVerification.currentQuestion + 1}/{richVerification.questions.length} · {richVerification.earnedPoints}/{richVerification.totalPoints}pts
      </div>
      {q.type === "mcq" && (
        <div>
          <div className="text-sm font-medium mb-2">{q.question}</div>
          <div className="space-y-1">
            {q.options.map((opt, i) => (
              <button key={i} onClick={() => setSelected(i)} className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${selected === i ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]" : "border-[hsl(var(--border))] text-[hsl(var(--foreground))]"}`}>
                {String.fromCharCode(65 + i)}. {opt}
              </button>
            ))}
          </div>
        </div>
      )}
      {q.type === "fill_blank" && (
        <div>
          <div className="text-sm mb-2">
            <span>{q.sentenceBefore} </span>
            <input
              autoFocus
              value={typeof selected === "string" ? selected : ""}
              onChange={(e) => setSelected(e.target.value)}
              className="inline-block bg-[hsl(var(--input))] border-b border-[hsl(var(--primary))] px-2 focus:outline-none text-[hsl(var(--primary))] min-w-[80px]"
              placeholder="___"
            />
            <span> {q.sentenceAfter}</span>
          </div>
        </div>
      )}
      {q.type === "true_false_fire" && (
        <div>
          <div className="text-xs text-[hsl(var(--muted-foreground))] mb-2">True or False?</div>
          <div className="space-y-1">
            {q.statements.map((stmt, i) => {
              const ans = Array.isArray(selected) ? (selected as boolean[])[i] : undefined;
              return (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs flex-1">{stmt.text}</span>
                  <button onClick={() => { const a = [...(Array.isArray(selected) ? selected as boolean[] : Array(q.statements.length).fill(null))]; a[i] = true; setSelected(a); }} className={`px-2 py-0.5 rounded text-xs ${ans === true ? "bg-green-700/40 text-green-300" : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"}`}>T</button>
                  <button onClick={() => { const a = [...(Array.isArray(selected) ? selected as boolean[] : Array(q.statements.length).fill(null))]; a[i] = false; setSelected(a); }} className={`px-2 py-0.5 rounded text-xs ${ans === false ? "bg-red-700/40 text-red-300" : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]"}`}>F</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {q.type === "match_pairs" && (
        <div>
          <div className="text-xs text-[hsl(var(--muted-foreground))] mb-2">{q.prompt}</div>
          <div className="space-y-1">
            {q.leftItems.map((item, i) => {
              const sel = Array.isArray(selected) ? (selected as number[])[i] : undefined;
              return (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs flex-1 bg-[hsl(var(--muted))] rounded px-2 py-1">{item}</span>
                  <span className="text-xs">→</span>
                  <select
                    value={sel ?? ""}
                    onChange={(e) => { const a = [...(Array.isArray(selected) ? selected as number[] : Array(q.leftItems.length).fill(null))]; a[i] = Number(e.target.value); setSelected(a); }}
                    className="bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded px-2 py-1 text-xs"
                  >
                    <option value="">—</option>
                    {q.rightItems.map((r, j) => <option key={j} value={j}>{r}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {q.type === "custom_answer" && (
        <div>
          <div className="text-sm mb-2">{q.question}</div>
          <textarea
            rows={4}
            value={typeof selected === "string" ? selected : ""}
            onChange={(e) => setSelected(e.target.value)}
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-xs resize-none focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
            placeholder={`Answer (min ${q.minWords} words)...`}
          />
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => { answerRichQuestion(selected); setSelected(null); }}
          disabled={selected === null || selected === "" || (Array.isArray(selected) && (selected as unknown[]).includes(null))}
          className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-xs disabled:opacity-40"
        >Submit</button>
        <button onClick={cancelRichVerification} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-xs">Cancel</button>
      </div>
    </div>
  );
}
