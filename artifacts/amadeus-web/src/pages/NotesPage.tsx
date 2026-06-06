import { useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { Plus, Trash2, Pin, Edit2, X, Check } from "lucide-react";
import type { WorkspaceNote } from "@/lib/types";

export function NotesPage() {
  const { notes, addNote, editNote, deleteNote } = useAmadeus();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "", icon: "📝" });
  const [editForm, setEditForm] = useState({ title: "", content: "" });

  const sorted = [...notes].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);

  const submit = () => {
    if (!form.title.trim()) return;
    addNote({ title: form.title.trim(), content: form.content.trim(), icon: form.icon });
    setForm({ title: "", content: "", icon: "📝" });
    setShowAdd(false);
  };

  const startEdit = (note: WorkspaceNote) => {
    setEditing(note.id);
    setEditForm({ title: note.title, content: note.content });
  };

  const saveEdit = (id: string) => {
    editNote(id, { title: editForm.title.trim() || "Untitled", content: editForm.content.trim() });
    setEditing(null);
  };

  return (
    <div className="overflow-y-auto h-full px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-bold text-lg">Notes</h1>
          <div className="text-xs text-[hsl(var(--muted-foreground))]">{notes.length} notes</div>
        </div>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm hover:opacity-90">
          <Plus size={16} /> New
        </button>
      </div>

      {showAdd && (
        <div className="mb-4 p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="flex gap-2 mb-2">
            <input
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
              className="w-12 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-2 py-2 text-center text-lg focus:outline-none"
              maxLength={2}
            />
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Note title"
              className="flex-1 bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[hsl(var(--primary)/0.5)]"
            />
          </div>
          <textarea
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Write your note..."
            rows={4}
            className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none resize-none"
          />
          <div className="flex gap-2">
            <button onClick={submit} className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm">Save</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg bg-[hsl(var(--muted))] text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {sorted.length === 0 && <div className="text-center py-8 text-[hsl(var(--muted-foreground))] text-sm">No notes yet.</div>}
        {sorted.map((note) => (
          <div key={note.id} className={`p-4 rounded-xl bg-[hsl(var(--card))] border transition-colors ${note.pinned ? "border-[hsl(var(--primary)/0.3)]" : "border-[hsl(var(--border))]"}`}>
            {editing === note.id ? (
              <div>
                <input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-1.5 text-sm mb-2 focus:outline-none"
                />
                <textarea
                  value={editForm.content}
                  onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                  rows={4}
                  className="w-full bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-lg px-3 py-1.5 text-sm resize-none focus:outline-none mb-2"
                />
                <div className="flex gap-2">
                  <button onClick={() => saveEdit(note.id)} className="flex items-center gap-1 px-3 py-1.5 rounded bg-green-700/40 text-green-300 text-xs"><Check size={12} /> Save</button>
                  <button onClick={() => setEditing(null)} className="flex items-center gap-1 px-3 py-1.5 rounded bg-[hsl(var(--muted))] text-xs"><X size={12} /> Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{note.icon || "📝"}</span>
                    <span className="font-medium text-sm">{note.title}</span>
                    {note.pinned && <Pin size={12} className="text-[hsl(var(--primary))]" />}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => editNote(note.id, { pinned: !note.pinned })} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--primary))]">
                      <Pin size={12} />
                    </button>
                    <button onClick={() => startEdit(note)} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
                      <Edit2 size={12} />
                    </button>
                    <button onClick={() => deleteNote(note.id)} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-red-400">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                {note.content && (
                  <p className="text-xs text-[hsl(var(--muted-foreground))] whitespace-pre-wrap line-clamp-4">{note.content}</p>
                )}
                <div className="text-[10px] text-[hsl(var(--muted-foreground)/0.5)] mt-2">{new Date(note.updatedAt).toLocaleString()}</div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
