import { useEffect, useRef, useState } from "react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { MarkdownText } from "@/components/MarkdownText";
import { ActionCard } from "@/components/ActionCard";
import { Send, Square, Cpu, AlertCircle } from "lucide-react";

export function ChatPage() {
  const {
    chat, sendUser, abort, isStreaming, activeProvider, voiceLevel,
    markActionExecuted, cancelAction, economy, mode,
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

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[hsl(195_100%_50%/0.3)] to-[hsl(350_80%_55%/0.3)] border border-[hsl(var(--primary)/0.4)] flex items-center justify-center">
            <span className="text-[hsl(var(--primary))] font-bold text-xs">K</span>
          </div>
          <div>
            <div className="font-semibold text-sm">Makise Kurisu — AMADEUS</div>
            <div className="text-[10px] text-[hsl(var(--muted-foreground))] font-mono">
              {isStreaming ? (
                <span className="text-[hsl(var(--primary))] animate-pulse">
                  {activeProvider ? `● Streaming via ${activeProvider}` : "● Thinking..."}
                </span>
              ) : (
                `Mode: ${mode.toUpperCase()} · ${economy.tokens}t`
              )}
            </div>
          </div>
        </div>
        {isStreaming && (
          <button
            onClick={abort}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[hsl(var(--muted))] hover:bg-[hsl(var(--border))] text-xs text-[hsl(var(--muted-foreground))] transition-colors"
          >
            <Square size={12} /> Stop
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {chat.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4 py-16">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[hsl(195_100%_50%/0.15)] to-[hsl(350_80%_55%/0.15)] border border-[hsl(var(--primary)/0.2)] flex items-center justify-center">
              <Cpu size={32} className="text-[hsl(var(--primary))]" />
            </div>
            <div>
              <div className="font-mono text-[hsl(var(--primary))] text-lg font-bold">AMADEUS Online</div>
              <div className="text-sm text-[hsl(var(--muted-foreground))] mt-1 max-w-xs">
                Makise Kurisu is ready. Start the conversation.
              </div>
            </div>
            <div className="text-xs text-[hsl(var(--muted-foreground)/0.5)] font-mono">
              Go to Settings to configure your AI provider.
            </div>
          </div>
        )}

        {chat.map((turn) => {
          if (turn.role === "system") {
            return (
              <div key={turn.id} className="flex justify-center">
                <div className="bubble-system px-3 py-2 max-w-lg text-xs text-[hsl(var(--muted-foreground))] text-center flex items-center gap-2">
                  <AlertCircle size={12} className="text-[hsl(var(--accent))] flex-shrink-0" />
                  <span>{turn.content}</span>
                </div>
              </div>
            );
          }

          const isUser = turn.role === "user";
          return (
            <div key={turn.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] ${isUser ? "" : "min-w-[200px]"}`}>
                {!isUser && (
                  <div className="text-[10px] text-[hsl(var(--muted-foreground))] font-mono mb-1 pl-1">
                    KURISU {turn.provider ? `· ${turn.provider}` : ""}
                  </div>
                )}
                <div className={`px-4 py-3 ${isUser ? "bubble-user text-sm" : "bubble-kurisu text-sm"} ${turn.pending ? "cursor-blink" : ""}`}>
                  {isUser ? (
                    <span className="whitespace-pre-wrap">{turn.content}</span>
                  ) : (
                    <MarkdownText>{turn.content}</MarkdownText>
                  )}
                </div>

                {/* Action cards */}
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
                  <div className="text-[10px] text-[hsl(var(--muted-foreground)/0.5)] pl-1 mt-1">
                    {new Date(turn.ts).toLocaleTimeString()}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Voice level indicator */}
        {isStreaming && voiceLevel > 0 && (
          <div className="flex justify-start pl-4">
            <div className="flex items-end gap-0.5 h-6">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-[hsl(var(--primary))] rounded-full transition-all duration-100"
                  style={{ height: `${Math.max(20, voiceLevel * 100 * (0.4 + Math.sin(i * 1.2) * 0.6))}%` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-[hsl(var(--border))] bg-[hsl(var(--card)/0.3)]">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Send a message..."
            rows={1}
            disabled={isStreaming}
            className="flex-1 resize-none bg-[hsl(var(--input))] border border-[hsl(var(--border))] rounded-xl px-4 py-3 text-sm text-[hsl(var(--foreground))] placeholder-[hsl(var(--muted-foreground))] focus:outline-none focus:border-[hsl(var(--primary)/0.5)] focus:ring-1 focus:ring-[hsl(var(--primary)/0.3)] disabled:opacity-50 transition-colors max-h-32 min-h-[44px]"
            style={{ height: "44px" }}
            onInput={(e) => {
              const t = e.currentTarget;
              t.style.height = "44px";
              t.style.height = Math.min(128, t.scrollHeight) + "px";
            }}
          />
          <button
            onClick={submit}
            disabled={!input.trim() || isStreaming}
            className="p-3 rounded-xl bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] disabled:opacity-40 hover:opacity-90 transition-all flex-shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="text-[10px] text-[hsl(var(--muted-foreground)/0.5)] mt-1 pl-1">
          Enter to send · Shift+Enter for newline
        </div>
      </div>
    </div>
  );
}
