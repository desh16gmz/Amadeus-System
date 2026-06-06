import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { Plus, ShoppingBag, Trash2, Coins } from "lucide-react";

export function StorePage() {
  const { store, economy, addStoreItem, removeStoreItem, redeem } = useAmadeus();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: "", cost: "20", description: "" });
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const submit = () => {
    if (!form.title.trim()) return;
    addStoreItem({ title: form.title.trim(), cost: Number(form.cost) || 20, description: form.description.trim() || undefined });
    setForm({ title: "", cost: "20", description: "" });
    setShowAdd(false);
  };

  const handleRedeem = (id: string, title: string, cost: number) => {
    const ok = redeem(id);
    setMessage(ok ? { text: `Redeemed "${title}"`, ok: true } : { text: `Not enough tokens (need ${cost}t)`, ok: false });
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="overflow-y-auto h-full px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-bold text-lg">Reward Store</h1>
          <div className="text-xs text-amber-400 font-mono flex items-center gap-1">
            <Coins size={12} /> {economy.tokens} tokens available
          </div>
        </div>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm hover:opacity-90">
          <Plus size={16} /> Add
        </button>
      </div>

      {message && (
        <div className={`mb-3 px-4 py-2 rounded-lg text-sm ${message.ok ? "bg-green-950/50 border border-green-800/50 text-green-400" : "bg-red-950/50 border border-red-800/50 text-red-400"}`}>
          {message.text}
        </div>
      )}

      {showAdd && (
        <div className="mb-4 p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="text-sm font-semibold mb-3">New Reward</div>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Reward name" className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none" />
          <input value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} type="number" placeholder="Cost in tokens" className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none" />
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description (optional)" className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none" />
          <div className="flex gap-2">
            <button onClick={submit} className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm">Add</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {store.length === 0 && <div className="text-center py-8 text-[hsl(var(--muted-foreground))] text-sm">Store is empty.</div>}
        {store.map((item) => {
          const canAfford = economy.tokens >= item.cost;
          return (
            <div key={item.id} className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-[hsl(var(--muted))] flex items-center justify-center text-xl flex-shrink-0">
                <ShoppingBag size={20} className="text-[hsl(var(--muted-foreground))]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm">{item.title}</div>
                {item.description && <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">{item.description}</div>}
                <div className="text-sm font-bold text-amber-400 mt-1">{item.cost}t</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleRedeem(item.id, item.title, item.cost)}
                  disabled={!canAfford}
                  className="px-3 py-1.5 rounded-lg bg-amber-700/30 text-amber-300 text-xs border border-amber-700/40 hover:bg-amber-700/50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Redeem
                </button>
                <button onClick={() => removeStoreItem(item.id)} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
