import { useEffect, useRef, useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { MarkdownText } from "@/components/MarkdownText";
import { ActionCard } from "@/components/ActionCard";
import { Square, ChevronRight, Radio, Zap } from "lucide-react";
import { formatDivergence } from "@/lib/worldline";

export function ChatPage() {
  const {
    chat, sendUser, abort, isStreaming, activeProvider, voiceLevel,
    markActionExecuted, cancelAction, economy, mode, worldline,
  } = useAmadeus();

  const [input, setInput] = useState("");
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

  const divergencePercent = Math.min(100, (worldline.divergence / 1.048596) * 100);

  return (
    <div
      className="flex flex-col h-full relative overflow-hidden"
      style={{ background: "#080b12" }}
    >
      {/* Grid overlay */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(hsl(195 100% 50% / 0.04) 1px, transparent 1px),
            linear-gradient(90deg, hsl(195 100% 50% / 0.04) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* Scanline overlay */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(195 100% 50% / 0.012) 2px, hsl(195 100% 50% / 0.012) 4px)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      {/* Header */}
      <div
        style={{
          background: "linear-gradient(180deg, hsl(225 30% 7%) 0%, hsl(225 25% 6%) 100%)",
          borderBottom: "1px solid hsl(195 100% 50% / 0.12)",
          flexShrink: 0,
          position: "relative",
          zIndex: 5,
        }}
      >
        {/* Top row: AMADEUS | + | tokens */}
        <div className="flex items-center gap-2 px-4 pt-3 pb-1">
          <div className="flex-1">
            <span
              className="font-mono font-bold text-glow-cyan tracking-widest text-sm"
              style={{ color: "hsl(195 100% 60%)" }}
            >
              AMADEUS
            </span>
          </div>
          <div
            className="flex items-center gap-1.5 font-mono text-[11px] px-2 py-1 rounded-md"
            style={{
              background: "hsl(195 100% 50% / 0.08)",
              border: "1px solid hsl(195 100% 50% / 0.2)",
              color: "hsl(210 20% 80%)",
            }}
          >
            <Zap size={11} style={{ color: "hsl(195 100% 60%)" }} fill="hsl(195 100% 60%)" />
            <span className="font-semibold" style={{ color: "hsl(210 20% 90%)" }}>
              {economy.tokens}t
            </span>
          </div>
        </div>

        {/* Reading Steiner strip */}
        <div className="flex items-center gap-2 px-4 pb-2">
          <div
            className="w-[7px] h-[7px] rounded-full flex-shrink-0"
            style={{
              background: isStreaming ? "hsl(195 100% 50%)" : "hsl(142 76% 52%)",
              boxShadow: isStreaming
                ? "0 0 7px hsl(195 100% 50%)"
                : "0 0 7px hsl(142 76% 52%)",
              animation: isStreaming ? "amadeus-blink 1s ease-in-out infinite" : undefined,
            }}
          />
          <span
            className="font-mono text-[9px] tracking-widest uppercase"
            style={{ color: "hsl(210 15% 40%)" }}
          >
            Reading Steiner
          </span>
          <span
            className="font-mono text-[9px] font-semibold"
            style={{ color: "hsl(195 100% 58%)" }}
          >
            α {formatDivergence(worldline.divergence)}%
          </span>
          <div className="flex-1" />
          <span
            className="font-mono text-[9px] tracking-wider uppercase"
            style={{ color: "hsl(210 15% 32%)" }}
          >
            {isStreaming
              ? activeProvider ? `Streaming · ${activeProvider}` : "Thinking..."
              : `Mode ${mode.toUpperCase()}`}
          </span>
        </div>

        {/* Divergence progress bar */}
        <div
          style={{
            height: 2,
            background: "hsl(215 30% 12%)",
            margin: "0 16px 0",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${divergencePercent}%`,
              background: "linear-gradient(90deg, hsl(195 100% 35%), hsl(195 100% 65%))",
              transition: "width 1s ease",
            }}
          />
        </div>
        <div style={{ height: 8 }} />
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
        style={{ position: "relative", zIndex: 2 }}
      >
        {chat.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-5 py-16">
            <div
              className="font-mono font-bold tracking-widest text-glow-cyan"
              style={{ color: "hsl(195 100% 60%)", fontSize: "1.1rem" }}
            >
              AMADEUS ONLINE
            </div>
            <div
              className="font-mono text-xs"
              style={{ color: "hsl(210 15% 35%)", letterSpacing: "0.06em" }}
            >
              α {formatDivergence(worldline.divergence)}% · Reading Steiner confirmed
            </div>
            <div
              className="text-sm max-w-xs"
              style={{ color: "hsl(210 15% 50%)" }}
            >
              Makise Kurisu is ready. Configure your AI provider in Settings, then speak.
            </div>
          </div>
        )}

        {chat.map((turn) => {
          if (turn.role === "system") {
            return (
              <div key={turn.id} className="flex justify-center py-0.5">
                <div className="bubble-system px-4 py-1.5 text-center">
                  {turn.content}
                </div>
              </div>
            );
          }

          const isUser = turn.role === "user";
          return (
            <div key={turn.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div className={`${isUser ? "max-w-[78%]" : "max-w-[80%] min-w-[200px]"}`}>

                {!isUser && (
                  <div
                    className="flex items-center gap-1.5 font-mono mb-1.5 pl-0.5"
                    style={{ fontSize: "9px", color: "hsl(195 100% 55%)", letterSpacing: "0.14em", fontWeight: 600 }}
                  >
                    <Radio size={9} />
                    KURISU
                    {turn.provider && (
                      <span style={{ color: "hsl(210 15% 35%)", fontWeight: 400, marginLeft: 4 }}>
                        via {turn.provider}
                      </span>
                    )}
                  </div>
                )}

                <div className={`px-4 py-3 ${isUser ? "bubble-user text-sm" : "bubble-kurisu text-sm"} ${turn.pending ? "cursor-blink" : ""}`}>
                  {isUser ? (
                    <span className="whitespace-pre-wrap">{turn.content}</span>
                  ) : (
                    <MarkdownText>{turn.content}</MarkdownText>
                  )}
                </div>

                {turn.actions && turn.actions.length > 0 && (
                  <div className="mt-2 space-y-1">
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

                {!isUser && (
                  <div
                    className="font-mono pl-0.5 mt-1"
                    style={{ fontSize: "9px", color: "hsl(210 15% 28%)" }}
                  >
                    {new Date(turn.ts).toLocaleTimeString()}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Streaming typing indicator */}
        {isStreaming && voiceLevel === 0 && (
          <div className="flex justify-start">
            <div
              className="px-4 py-3 bubble-kurisu"
              style={{ display: "flex", gap: 5, alignItems: "center" }}
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: "hsl(195 100% 50% / 0.7)",
                    animation: "amadeus-blink 1.2s ease-in-out infinite",
                    animationDelay: `${i * 220}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Voice level bars */}
        {isStreaming && voiceLevel > 0 && (
          <div className="flex justify-start pl-1">
            <div
              className="px-4 py-3 bubble-kurisu flex items-end gap-0.5"
              style={{ height: 44 }}
            >
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 rounded-full transition-all duration-100"
                  style={{
                    height: `${Math.max(20, voiceLevel * 100 * (0.4 + Math.sin(i * 1.2) * 0.6))}%`,
                    background: "hsl(195 100% 50%)",
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div
        style={{
          padding: "10px 14px 16px",
          borderTop: "1px solid hsl(195 100% 50% / 0.1)",
          background: "hsl(222 28% 6% / 0.98)",
          backdropFilter: "blur(8px)",
          flexShrink: 0,
          position: "relative",
          zIndex: 5,
        }}
      >
        <div className="flex items-end gap-2 mb-2">
          <div
            className="flex-1"
            style={{
              background: "hsl(220 25% 8%)",
              borderRadius: 12,
              border: "1px solid hsl(195 100% 50% / 0.15)",
              padding: "10px 14px",
              minHeight: 44,
              display: "flex",
              alignItems: "center",
              transition: "border-color 0.2s",
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Speak, Desh."
              rows={1}
              disabled={isStreaming}
              style={{
                background: "none",
                border: "none",
                outline: "none",
                color: "hsl(210 20% 88%)",
                fontSize: 14,
                width: "100%",
                resize: "none",
                fontFamily: "var(--app-font-sans)",
                lineHeight: 1.5,
                height: 24,
                maxHeight: 128,
              }}
              onInput={(e) => {
                const t = e.currentTarget;
                t.style.height = "24px";
                t.style.height = Math.min(128, t.scrollHeight) + "px";
              }}
            />
          </div>

          {isStreaming ? (
            <button
              onClick={abort}
              style={{
                width: 44, height: 44, borderRadius: 12,
                background: "hsl(350 80% 50%)",
                border: "none", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
                boxShadow: "0 0 14px hsl(350 80% 55% / 0.4)",
              }}
            >
              <Square size={15} color="white" fill="white" />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={!input.trim()}
              style={{
                width: 44, height: 44, borderRadius: 12,
                background: "hsl(195 100% 42%)",
                border: "none", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
                boxShadow: "0 0 18px hsl(195 100% 50% / 0.3), inset 0 1px 0 hsl(195 100% 75% / 0.2)",
                opacity: input.trim() ? 1 : 0.4,
                transition: "opacity 0.2s, box-shadow 0.2s",
              }}
            >
              <ChevronRight size={18} color="hsl(200 80% 8%)" strokeWidth={2.5} />
            </button>
          )}
        </div>

        <div
          className="font-mono text-center"
          style={{ fontSize: "9px", color: "hsl(210 15% 28%)", letterSpacing: "0.08em" }}
        >
          El Psy Kongroo
        </div>
      </div>

      <style>{`
        @keyframes amadeus-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.25; }
        }
      `}</style>
    </div>
  );
}
