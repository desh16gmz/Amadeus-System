import { useState, useEffect, useRef } from "react";
import { Send, Square, Menu, Plus, Zap, Radio } from "lucide-react";

const MESSAGES = [
  { id: "1", role: "assistant", content: "Reading Steiner engaged. I detect a 0.000043% divergence shift since our last session — negligible, but I'm logging it. What's the operation today, Desh?", provider: "groq" },
  { id: "2", role: "user", content: "I need to finish the neural compression paper by Friday." },
  { id: "3", role: "assistant", content: "Deadline analysis: you have **67 hours**. Based on your velocity from the lab report last week, that's feasible — but only if you eliminate the context-switching.\n\nI'll set a 3-hour deep work block. No interruptions. Not even from me.", provider: "groq" },
];

function WaveBar({ delay, height }: { delay: number; height: number }) {
  return (
    <div
      style={{
        width: 2,
        height,
        borderRadius: 1,
        background: "hsl(195 100% 50% / 0.7)",
        animationDelay: `${delay}ms`,
        animation: "amadeus-wave 1.4s ease-in-out infinite alternate",
      }}
    />
  );
}

export function Signal() {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setStreaming(false), 2000);
    return () => clearTimeout(t);
  }, []);

  const waveBars = [3, 5, 8, 6, 10, 7, 4, 9, 5, 7, 3, 6, 8, 4, 10];

  return (
    <div
      style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        background: "hsl(230 18% 5%)",
        width: "100%",
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        color: "hsl(210 20% 92%)",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        @keyframes amadeus-wave {
          from { transform: scaleY(0.3); opacity: 0.4; }
          to   { transform: scaleY(1);   opacity: 1; }
        }
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: hsl(195 100% 50% / 0.2); border-radius: 2px; }
      `}</style>

      {/* Status bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 14px",
        borderBottom: "1px solid hsl(215 25% 14%)",
        background: "hsl(230 18% 6% / 0.95)",
        backdropFilter: "blur(12px)",
        flexShrink: 0,
      }}>
        <button style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "hsl(210 20% 75%)", display: "flex" }}>
          <Menu size={15} />
        </button>

        <div style={{
          width: 7, height: 7, borderRadius: "50%",
          background: streaming ? "hsl(195 100% 50%)" : "hsl(142 76% 52%)",
          boxShadow: streaming ? "0 0 6px hsl(195 100% 50%)" : "0 0 6px hsl(142 76% 52%)",
          animation: streaming ? "pulse-dot 1s ease-in-out infinite" : "none",
          flexShrink: 0,
        }} />

        <span style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 10,
          color: "hsl(210 15% 55%)",
          flex: 1,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          letterSpacing: "0.04em",
        }}>
          {streaming ? `LINK · GROQ` : "Session / Main"}
        </span>

        <button style={{ background: "none", border: "none", cursor: "pointer", color: "hsl(210 15% 45%)", display: "flex", padding: 2 }}>
          <Plus size={13} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <Zap size={11} color="hsl(195 100% 50%)" fill="hsl(195 100% 50%)" />
          <span style={{ fontSize: 11, fontWeight: 600, color: "hsl(210 20% 88%)", letterSpacing: "0.02em" }}>
            247 TKN
          </span>
        </div>
      </div>

      {/* Waveform strip */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        padding: "8px 16px",
        height: 32,
        flexShrink: 0,
        borderBottom: "1px solid hsl(215 25% 12%)",
      }}>
        {waveBars.map((h, i) => (
          <WaveBar key={i} delay={i * 80} height={streaming ? h * 2 : 4} />
        ))}
      </div>

      {/* Chat messages */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        padding: "14px 14px 6px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}>
        {MESSAGES.map((msg) => (
          <div key={msg.id} style={{
            display: "flex",
            flexDirection: "column",
            alignItems: msg.role === "user" ? "flex-end" : "flex-start",
            gap: 3,
          }}>
            {msg.role === "assistant" && (
              <span style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 9,
                color: "hsl(195 100% 50%)",
                letterSpacing: "0.12em",
                fontWeight: 600,
                paddingLeft: 2,
              }}>KURISU</span>
            )}
            <div style={{
              maxWidth: "84%",
              borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "4px 16px 16px 16px",
              padding: "10px 13px",
              background: msg.role === "user"
                ? "hsl(195 100% 45%)"
                : "hsl(220 22% 11%)",
              border: msg.role === "assistant"
                ? "1px solid hsl(215 25% 17%)"
                : "none",
              boxShadow: msg.role === "user"
                ? "0 2px 12px hsl(195 100% 50% / 0.25)"
                : "none",
            }}>
              <div style={{
                fontSize: 13.5,
                lineHeight: 1.55,
                color: msg.role === "user" ? "hsl(200 80% 8%)" : "hsl(210 15% 85%)",
                fontWeight: msg.role === "user" ? 500 : 400,
              }}>
                {/* Simple markdown bold rendering */}
                {msg.content.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
                  part.startsWith("**") && part.endsWith("**")
                    ? <strong key={i} style={{ color: msg.role === "user" ? "hsl(200 80% 5%)" : "hsl(210 20% 95%)", fontWeight: 600 }}>{part.slice(2, -2)}</strong>
                    : <span key={i}>{part}</span>
                )}
              </div>
            </div>
            {msg.provider && msg.role === "assistant" && (
              <span style={{ fontSize: 9, color: "hsl(210 15% 35%)", paddingLeft: 2, fontFamily: "'JetBrains Mono', monospace" }}>
                via {msg.provider}
              </span>
            )}
          </div>
        ))}

        {/* Streaming cursor */}
        {streaming && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3 }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "hsl(195 100% 50%)", letterSpacing: "0.12em", fontWeight: 600, paddingLeft: 2 }}>KURISU</span>
            <div style={{
              borderRadius: "4px 16px 16px 16px",
              padding: "10px 14px",
              background: "hsl(220 22% 11%)",
              border: "1px solid hsl(215 25% 17%)",
              display: "flex",
              gap: 4,
              alignItems: "center",
            }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: "hsl(195 100% 50% / 0.7)",
                  animation: "pulse-dot 1.2s ease-in-out infinite",
                  animationDelay: `${i * 200}ms`,
                }} />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div style={{
        padding: "10px 12px 16px",
        borderTop: "1px solid hsl(215 25% 12%)",
        display: "flex",
        gap: 8,
        alignItems: "flex-end",
        background: "hsl(230 18% 5%)",
        flexShrink: 0,
      }}>
        <div style={{
          flex: 1,
          background: "hsl(220 22% 9%)",
          borderRadius: 16,
          border: "1px solid hsl(215 25% 18%)",
          padding: "10px 14px",
          minHeight: 44,
          display: "flex",
          alignItems: "center",
          boxShadow: "0 0 0 0 transparent",
          transition: "border-color 0.2s, box-shadow 0.2s",
        }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Speak, Desh."
            rows={1}
            style={{
              background: "none",
              border: "none",
              outline: "none",
              color: "hsl(210 20% 88%)",
              fontSize: 14,
              width: "100%",
              resize: "none",
              fontFamily: "'Inter', system-ui",
              lineHeight: 1.5,
            }}
          />
        </div>
        <button style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          background: streaming ? "hsl(350 80% 55%)" : "hsl(195 100% 45%)",
          border: "none",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: streaming
            ? "0 0 14px hsl(350 80% 55% / 0.5)"
            : "0 0 14px hsl(195 100% 50% / 0.4)",
          transition: "all 0.2s",
        }}>
          {streaming
            ? <Square size={16} color="white" fill="white" />
            : <Send size={16} color="hsl(200 80% 8%)" strokeWidth={2.5} />
          }
        </button>
      </div>
    </div>
  );
}
