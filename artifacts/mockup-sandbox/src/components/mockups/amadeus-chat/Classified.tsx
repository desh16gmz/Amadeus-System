import { useState, useEffect, useRef } from "react";
import { Square, Menu, Plus, Radio, Shield, ChevronRight } from "lucide-react";

const MESSAGES = [
  { id: "sys1", role: "system", content: "WORLDLINE SHIFT DETECTED · Δ +0.000043% · α→α" },
  { id: "1", role: "assistant", content: "I'm in. Reading Steiner confirmed the shift — negligible, but real.\n\nYou wanted to talk about the compression paper. I've been running projections. **67 hours** is tight but not impossible. Stop splitting your attention.", provider: "gemini" },
  { id: "2", role: "user", content: "Can you create a quest for it?" },
  { id: "3", role: "assistant", content: "Done.\n\n```action\n{\"type\":\"create_task\",\"title\":\"Neural Compression Paper — v1 Draft\",\"difficulty\":\"hard\",\"dueAt\":\"2025-06-08T23:59\"}\n```\n\n80 tokens on completion. That's my confidence level in you, Desh.", provider: "gemini" },
];

export function Classified() {
  const [streaming, setStreaming] = useState(false);
  const [input, setInput] = useState("");
  const [divergence] = useState("0.337187");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView();
  }, []);

  const renderContent = (text: string) => {
    const parts = text.split(/(```action[\s\S]*?```|\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("```action")) {
        return (
          <div key={i} style={{
            background: "hsl(350 60% 8%)",
            border: "1px solid hsl(350 80% 30% / 0.5)",
            borderRadius: 8,
            padding: "8px 10px",
            marginTop: 6,
            display: "flex",
            gap: 8,
            alignItems: "center",
          }}>
            <Shield size={12} color="hsl(350 80% 55%)" />
            <div>
              <div style={{ fontSize: 9, color: "hsl(350 80% 55%)", letterSpacing: "0.1em", fontFamily: "monospace", marginBottom: 2 }}>ACTION QUEUED</div>
              <div style={{ fontSize: 11, color: "hsl(210 15% 60%)", fontFamily: "monospace" }}>create_task · Neural Compression Paper · HARD</div>
            </div>
          </div>
        );
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} style={{ color: "hsl(195 100% 70%)", fontWeight: 600 }}>{part.slice(2, -2)}</strong>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div style={{
      fontFamily: "'Inter', 'JetBrains Mono', system-ui, monospace",
      background: "#080b12",
      width: "100%",
      height: "100dvh",
      display: "flex",
      flexDirection: "column",
      color: "hsl(210 20% 88%)",
      overflow: "hidden",
      position: "relative",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 2px; }
        ::-webkit-scrollbar-thumb { background: hsl(195 100% 50% / 0.15); }
        textarea { scrollbar-width: none; }
      `}</style>

      {/* Scanline overlay */}
      <div style={{
        position: "absolute",
        inset: 0,
        backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(195 100% 50% / 0.015) 2px, hsl(195 100% 50% / 0.015) 4px)",
        pointerEvents: "none",
        zIndex: 10,
      }} />

      {/* Grid overlay */}
      <div style={{
        position: "absolute",
        inset: 0,
        backgroundImage: `
          linear-gradient(hsl(195 100% 50% / 0.04) 1px, transparent 1px),
          linear-gradient(90deg, hsl(195 100% 50% / 0.04) 1px, transparent 1px)
        `,
        backgroundSize: "40px 40px",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      {/* Header */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        borderBottom: "1px solid hsl(195 100% 50% / 0.15)",
        background: "linear-gradient(180deg, hsl(225 30% 7%) 0%, hsl(225 25% 6%) 100%)",
        flexShrink: 0,
        position: "relative",
        zIndex: 5,
      }}>
        {/* Top bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px" }}>
          <button style={{ background: "none", border: "none", cursor: "pointer", color: "hsl(210 20% 55%)", display: "flex", padding: 2 }}>
            <Menu size={15} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 11,
              fontWeight: 600,
              color: "hsl(195 100% 60%)",
              letterSpacing: "0.15em",
            }}>AMADEUS</div>
          </div>
          <button style={{ background: "none", border: "none", cursor: "pointer", color: "hsl(210 15% 40%)", display: "flex", padding: 2 }}>
            <Plus size={13} />
          </button>
          <div style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10,
            color: "hsl(210 20% 75%)",
            background: "hsl(195 100% 50% / 0.08)",
            border: "1px solid hsl(195 100% 50% / 0.2)",
            borderRadius: 6,
            padding: "3px 7px",
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}>
            <span style={{ color: "hsl(195 100% 60%)", fontWeight: 600 }}>⚡</span>
            247t
          </div>
        </div>

        {/* Divergence strip */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "5px 14px 8px",
        }}>
          <div style={{
            width: 5, height: 5, borderRadius: "50%",
            background: "hsl(142 76% 52%)",
            boxShadow: "0 0 6px hsl(142 76% 52%)",
            animation: "glow-pulse 2s ease-in-out infinite",
          }} />
          <div style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 9,
            color: "hsl(210 15% 40%)",
            letterSpacing: "0.08em",
          }}>
            READING STEINER <span style={{ color: "hsl(195 100% 55%)", marginLeft: 6 }}>α {divergence}%</span>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 9,
            color: "hsl(210 15% 32%)",
            letterSpacing: "0.06em",
          }}>MODE IDLE</div>
        </div>

        {/* Progress bar toward S;G */}
        <div style={{
          height: 2,
          background: "hsl(215 30% 12%)",
          margin: "0 14px 0",
          borderRadius: 1,
          overflow: "hidden",
        }}>
          <div style={{
            height: "100%",
            width: "32%",
            background: "linear-gradient(90deg, hsl(195 100% 40%), hsl(195 100% 65%))",
            borderRadius: 1,
          }} />
        </div>
        <div style={{ height: 6 }} />
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        padding: "12px 14px 8px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        position: "relative",
        zIndex: 2,
      }}>
        {MESSAGES.map((msg) => {
          if (msg.role === "system") {
            return (
              <div key={msg.id} style={{
                display: "flex",
                justifyContent: "center",
                padding: "2px 0",
              }}>
                <div style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 9,
                  color: "hsl(195 100% 50% / 0.5)",
                  letterSpacing: "0.1em",
                  padding: "3px 10px",
                  border: "1px solid hsl(195 100% 50% / 0.12)",
                  borderRadius: 100,
                  background: "hsl(195 100% 50% / 0.05)",
                }}>
                  {msg.content}
                </div>
              </div>
            );
          }

          if (msg.role === "assistant") {
            return (
              <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3, maxWidth: "87%" }}>
                <div style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 8.5,
                  color: "hsl(195 100% 50%)",
                  letterSpacing: "0.14em",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}>
                  <Radio size={8} color="hsl(195 100% 50%)" />
                  KURISU
                </div>
                <div style={{
                  background: "hsl(222 28% 9%)",
                  border: "1px solid hsl(215 30% 16%)",
                  borderLeft: "2px solid hsl(195 100% 50% / 0.6)",
                  borderRadius: "2px 12px 12px 12px",
                  padding: "10px 12px",
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "hsl(210 15% 82%)",
                }}>
                  {renderContent(msg.content)}
                </div>
                {msg.provider && (
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8.5, color: "hsl(210 15% 28%)", paddingLeft: 2 }}>
                    via {msg.provider}
                  </span>
                )}
              </div>
            );
          }

          return (
            <div key={msg.id} style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{
                maxWidth: "82%",
                background: "hsl(195 90% 40%)",
                borderRadius: "12px 12px 2px 12px",
                padding: "9px 13px",
                fontSize: 13.5,
                lineHeight: 1.5,
                color: "hsl(200 60% 7%)",
                fontWeight: 500,
                boxShadow: "0 2px 16px hsl(195 100% 50% / 0.2)",
              }}>
                {msg.content}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div style={{
        padding: "10px 12px 18px",
        borderTop: "1px solid hsl(195 100% 50% / 0.1)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        background: "hsl(222 28% 6% / 0.98)",
        flexShrink: 0,
        position: "relative",
        zIndex: 5,
      }}>
        <div style={{
          display: "flex",
          gap: 8,
          alignItems: "flex-end",
        }}>
          <div style={{
            flex: 1,
            background: "hsl(220 25% 8%)",
            borderRadius: 12,
            border: "1px solid hsl(195 100% 50% / 0.15)",
            padding: "10px 14px",
            minHeight: 44,
            display: "flex",
            alignItems: "center",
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
                color: "hsl(210 20% 85%)",
                fontSize: 13.5,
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
            borderRadius: 12,
            background: "hsl(195 100% 42%)",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            boxShadow: "0 0 18px hsl(195 100% 50% / 0.35), inset 0 1px 0 hsl(195 100% 75% / 0.2)",
          }}>
            <ChevronRight size={17} color="hsl(200 80% 8%)" strokeWidth={2.5} />
          </button>
        </div>

        <div style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 9,
          color: "hsl(210 15% 28%)",
          letterSpacing: "0.08em",
          textAlign: "center",
        }}>
          El Psy Kongroo
        </div>
      </div>
    </div>
  );
}
