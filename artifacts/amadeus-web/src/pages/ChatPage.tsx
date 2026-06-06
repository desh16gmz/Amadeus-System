import { useEffect, useRef, useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { MarkdownText } from "@/components/MarkdownText";
import { ActionCard } from "@/components/ActionCard";
import { ArrowUp, Square, Plus, Zap, Menu } from "lucide-react";

/* ---- VoiceGraph ---- */
function VoiceGraph({ active, level, bars = 28, height = 36 }: { active: boolean; level: number; bars?: number; height?: number }) {
  const [seed, setSeed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (active) {
      timerRef.current = setInterval(() => setSeed((s) => s + 1), 70);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [active]);

  const vals = Array.from({ length: bars }, (_, i) => {
    const base = active ? 0.25 + Math.abs(Math.sin((i + seed) * 0.6)) * level : 0.08;
    const wobble = active ? (Math.random() * 0.3 - 0.15) * level : 0;
    return Math.max(0.05, Math.min(1, base + wobble));
  });

  return (
    <div style={{ display: "flex", alignItems: "flex-end", height, width: "100%", gap: 2 }}>
      {vals.map((v, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: `${v * 100}%`,
            background: active ? "#e63946" : "#22222c",
            borderRadius: 2,
            opacity: active ? 0.85 : 0.4,
            transition: "height 0.07s ease",
          }}
        />
      ))}
    </div>
  );
}

/* ---- Chat ---- */
export function ChatPage() {
  const {
    chat, sendUser, abort, isStreaming, activeProvider, voiceLevel,
    markActionExecuted, cancelAction, economy, mode,
    sessions, currentSessionId, createSession, switchSession, deleteSession,
  } = useAmadeus();

  const [input, setInput] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  const submit = async () => {
    const v = input.trim();
    if (!v || isStreaming) return;
    setInput("");
    await sendUser(v);
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  const currentSession = sessions.find((s) => s.id === currentSessionId);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#07070a", position: "relative" }}>

      {/* Status bar */}
      <div style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "8px 16px",
        borderBottom: "1px solid #22222c",
        flexShrink: 0,
        background: "#07070a",
      }}>
        <button
          onClick={() => setDrawerOpen(true)}
          style={{ background: "none", border: "none", cursor: "pointer", color: "#f5f5f7", padding: 2, display: "flex" }}
        >
          <Menu size={16} />
        </button>

        {/* Status dot */}
        <div style={{
          width: 6, height: 6, borderRadius: "50%",
          background: isStreaming ? "#e63946" : "#4ade80",
          flexShrink: 0,
        }} />

        {/* Session name / link status */}
        <span style={{
          color: "#8b8b96", fontSize: 11, fontWeight: 500,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          maxWidth: 160, flex: 1,
        }}>
          {isStreaming
            ? `LINK · ${activeProvider?.toUpperCase() || "ROUTING"}`
            : currentSession?.title || `MODE ${mode.toUpperCase()}`}
        </span>

        <button
          onClick={createSession}
          style={{ background: "none", border: "none", cursor: "pointer", color: "#8b8b96", padding: 2, marginRight: 4, display: "flex" }}
        >
          <Plus size={14} />
        </button>
        <Zap size={12} color="#e63946" fill="#e63946" />
        <span style={{ color: "#f5f5f7", fontSize: 11, fontWeight: 600 }}>{economy.tokens} TKN</span>
      </div>

      {/* Voice graph */}
      <div style={{ padding: "6px 16px 4px", flexShrink: 0 }}>
        <VoiceGraph active={isStreaming} level={Math.max(0.3, voiceLevel)} />
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: "auto",
        padding: "16px 16px 8px",
        display: "flex", flexDirection: "column", gap: 10,
      }}>
        {/* Empty state */}
        {chat.length === 0 && (
          <div style={{
            flex: 1, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            paddingTop: 40, paddingBottom: 40, gap: 16,
          }}>
            <img
              src="/amadeus-web/kurisu.png"
              alt="Kurisu"
              style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            <p style={{ color: "#8b8b96", textAlign: "center", lineHeight: 1.6, fontSize: 14 }}>
              AMADEUS online. Configure a provider in the Hub if you haven't.<br />
              Then talk to me, Desh.
            </p>
          </div>
        )}

        {chat.map((turn) => {
          if (turn.role === "system") {
            return (
              <div key={turn.id} style={{ display: "flex", justifyContent: "center", padding: "4px 0" }}>
                <div className="bubble-system" style={{ padding: "6px 12px", maxWidth: "92%", textAlign: "center" }}>
                  {turn.content}
                </div>
              </div>
            );
          }

          const isUser = turn.role === "user";
          return (
            <div key={turn.id} style={{ display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start", gap: 6 }}>
              <div
                className={`${isUser ? "bubble-user" : "bubble-kurisu"} ${turn.pending ? "cursor-blink" : ""}`}
                style={{
                  maxWidth: "85%",
                  paddingLeft: 14, paddingRight: 14,
                  paddingTop: 10, paddingBottom: 10,
                  fontSize: 14,
                  lineHeight: 1.45,
                }}
              >
                {!isUser && (
                  <div style={{ color: "#e63946", fontSize: 10, fontWeight: 600, marginBottom: 4, letterSpacing: 1 }}>
                    KURISU
                  </div>
                )}
                {isUser ? (
                  <span style={{ whiteSpace: "pre-wrap", color: "#ffffff" }}>{turn.content}</span>
                ) : (
                  <MarkdownText>{turn.content}</MarkdownText>
                )}
                {turn.provider && !isUser && (
                  <div style={{ color: "#8b8b96", fontSize: 9, marginTop: 4 }}>via {turn.provider}</div>
                )}
              </div>

              {turn.actions && turn.actions.length > 0 && (
                <div style={{ width: "92%", display: "flex", flexDirection: "column", gap: 6 }}>
                  {turn.actions.map((pa) => (
                    <ActionCard
                      key={pa.id}
                      action={pa}
                      onExecuted={(result) => markActionExecuted(turn.id, pa.id, result)}
                      onCancelled={() => cancelAction(turn.id, pa.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div style={{
        display: "flex", alignItems: "flex-end", gap: 8,
        padding: "10px 12px 14px",
        borderTop: "1px solid #22222c",
        background: "#101015",
        flexShrink: 0,
      }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Speak, Desh."
          rows={1}
          disabled={isStreaming}
          style={{
            flex: 1,
            minHeight: 42, maxHeight: 120,
            borderRadius: 14,
            background: "#1a1a22",
            border: "none",
            outline: "none",
            color: "#f5f5f7",
            fontSize: 14,
            padding: "10px 14px",
            resize: "none",
            fontFamily: "Inter, system-ui, sans-serif",
            lineHeight: 1.45,
          }}
          onInput={(e) => {
            const t = e.currentTarget;
            t.style.height = "42px";
            t.style.height = Math.min(120, t.scrollHeight) + "px";
          }}
        />
        {isStreaming ? (
          <button
            onClick={abort}
            style={{
              width: 42, height: 42, borderRadius: 14,
              background: "#ff4d6d",
              border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Square size={18} color="#ffffff" fill="#ffffff" />
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={!input.trim()}
            style={{
              width: 42, height: 42, borderRadius: 14,
              background: "#e63946",
              border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              opacity: input.trim() ? 1 : 0.45,
              transition: "opacity 0.15s",
            }}
          >
            <ArrowUp size={20} color="#ffffff" />
          </button>
        )}
      </div>

      {/* Sessions drawer */}
      {drawerOpen && (
        <>
          <div
            onClick={() => setDrawerOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 40 }}
          />
          <div style={{
            position: "fixed", left: 0, top: 0, bottom: 0,
            width: "82%", maxWidth: 340,
            background: "#07070a",
            borderRight: "1px solid #22222c",
            zIndex: 50,
            display: "flex", flexDirection: "column",
            paddingTop: 16,
          }}>
            <div style={{ display: "flex", alignItems: "center", padding: "0 16px 10px" }}>
              <span style={{ color: "#f5f5f7", fontSize: 16, fontWeight: 600, flex: 1 }}>Conversations</span>
              <button
                onClick={() => { createSession(); setDrawerOpen(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 4,
                  background: "#e63946", border: "none", cursor: "pointer",
                  borderRadius: 10, padding: "6px 10px", color: "#fff",
                  fontSize: 12, fontWeight: 600,
                }}
              >
                <Plus size={14} /> New
              </button>
            </div>
            <div style={{ height: 1, background: "#22222c" }} />
            <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 6 }}>
              {[...sessions]
                .sort((a, b) => b.lastMessageAt - a.lastMessageAt)
                .map((s) => {
                  const active = s.id === currentSessionId;
                  const lastTurn = s.chat[s.chat.length - 1];
                  const preview = lastTurn ? lastTurn.content.slice(0, 60) : "Empty";
                  return (
                    <div
                      key={s.id}
                      onClick={() => { switchSession(s.id); setDrawerOpen(false); }}
                      style={{
                        background: active ? "#7a1828" : "#101015",
                        border: `1px solid ${active ? "#e63946" : "#22222c"}`,
                        borderRadius: 12, padding: 10, cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{
                          flex: 1, color: active ? "#ffe2e6" : "#f5f5f7",
                          fontSize: 13, fontWeight: 600,
                          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                        }}>{s.title}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                          style={{ background: "none", border: "none", cursor: "pointer", color: "#ff4d6d", fontSize: 14, lineHeight: 1 }}
                        >×</button>
                      </div>
                      <div style={{ color: "#8b8b96", fontSize: 11, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{preview}</div>
                    </div>
                  );
                })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
