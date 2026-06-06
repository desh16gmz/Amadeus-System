import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { Plus, Trash2, TrendingUp, TrendingDown } from "lucide-react";

const CATEGORIES = ["Food","Transport","Health","Entertainment","Education","Utilities","Shopping","Other"];

export function FinancePage() {
  const { finance, addFinance, removeFinance } = useAmadeus();
  const [showAdd, setShowAdd] = useState(false);
  const [kind, setKind] = useState<"income"|"expense">("expense");
  const [form, setForm] = useState({ amount: "", currency: "INR", source: "", category: "Food", note: "" });

  const total7 = (() => {
    const cutoff = Date.now() - 7 * 86400_000;
    const recent = finance.filter((f) => f.ts >= cutoff);
    const income = recent.filter((f) => f.kind === "income").reduce((a, b) => a + b.amount, 0);
    const expense = recent.filter((f) => f.kind === "expense").reduce((a, b) => a + b.amount, 0);
    return { income, expense, net: income - expense };
  })();

  const submit = () => {
    const amount = parseFloat(form.amount);
    if (!amount || !form.source.trim()) return;
    addFinance({ amount, currency: form.currency, kind, source: form.source.trim(), category: form.category, note: form.note.trim() || undefined });
    setForm({ amount: "", currency: "INR", source: "", category: "Food", note: "" });
    setShowAdd(false);
  };

  return (
    <div className="overflow-y-auto h-full px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-bold text-lg">Finance</h1>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm hover:opacity-90">
          <Plus size={16} /> Log
        </button>
      </div>

      {/* 7-day summary */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
          <div className="text-lg font-bold text-green-400">+{total7.income.toLocaleString()}</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">7d Income</div>
        </div>
        <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
          <div className="text-lg font-bold text-red-400">-{total7.expense.toLocaleString()}</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">7d Expense</div>
        </div>
        <div className="p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-center">
          <div className={`text-lg font-bold ${total7.net >= 0 ? "text-green-400" : "text-red-400"}`}>{total7.net >= 0 ? "+" : ""}{total7.net.toLocaleString()}</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">Net</div>
        </div>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="mb-4 p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="flex gap-2 mb-3">
            {(["expense","income"] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} className={`flex-1 py-1.5 rounded-lg text-sm border transition-colors ${kind === k ? k === "expense" ? "border-red-700 text-red-400 bg-red-950/30" : "border-green-700 text-green-400 bg-green-950/30" : "border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]"}`}>
                {k.charAt(0).toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex gap-2 mb-2">
            <input
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="Amount"
              type="number"
              className="flex-1 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
            />
            <input
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              placeholder="INR"
              className="w-20 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none"
            />
          </div>
          <input
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            placeholder="Source / description"
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none"
          />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Note (optional)"
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none"
          />
          <div className="flex gap-2">
            <button onClick={submit} className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm">Log</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-sm">Cancel</button>
          </div>
        </div>
      )}

      {/* Entries */}
      <div className="space-y-2">
        {finance.length === 0 && <div className="text-center py-8 text-[hsl(var(--muted-foreground))] text-sm">No entries yet.</div>}
        {finance.map((e) => (
          <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
            <div className={e.kind === "income" ? "text-green-400" : "text-red-400"}>
              {e.kind === "income" ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm">{e.source}</div>
              <div className="text-[10px] text-[hsl(var(--muted-foreground))]">{e.category} · {new Date(e.ts).toLocaleDateString()}</div>
            </div>
            <div className={`text-sm font-mono font-bold ${e.kind === "income" ? "text-green-400" : "text-red-400"}`}>
              {e.kind === "income" ? "+" : "-"}{e.amount.toLocaleString()} {e.currency}
            </div>
            <button onClick={() => removeFinance(e.id)} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-red-400">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
