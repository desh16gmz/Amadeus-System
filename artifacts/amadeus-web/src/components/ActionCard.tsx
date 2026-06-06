import { ParsedAction, summarizeAction, buildMessageUrl } from "@/lib/actions";
import { ExternalLink, MessageSquare, CheckCircle, XCircle, Clock } from "lucide-react";

interface Props {
  action: ParsedAction;
  onExecuted?: (result?: string) => void;
  onCancelled?: () => void;
}

export function ActionCard({ action, onExecuted, onCancelled }: Props) {
  const a = action.action;
  const isExternal = a.type === "send_message" || a.type === "open_url";
  const summary = summarizeAction(a);

  if (action.status === "executed") {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-950/30 border border-green-800/30 text-green-400 text-xs">
        <CheckCircle size={12} />
        <span>{summary}</span>
        {action.result && <span className="text-green-600">— {action.result}</span>}
      </div>
    );
  }
  if (action.status === "cancelled") {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-950/30 border border-neutral-700/30 text-neutral-500 text-xs line-through">
        <XCircle size={12} />
        <span>{summary}</span>
      </div>
    );
  }
  if (action.status === "failed") {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-950/30 border border-red-800/30 text-red-400 text-xs">
        <XCircle size={12} />
        <span>{summary} — {action.result}</span>
      </div>
    );
  }
  if (action.status === "pending" && !isExternal) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-950/20 border border-cyan-800/20 text-cyan-600 text-xs">
        <Clock size={12} className="animate-spin" />
        <span>Processing: {summary}</span>
      </div>
    );
  }

  // External pending — needs user confirmation
  if (a.type === "send_message") {
    const { url, needsRecipient } = buildMessageUrl(a);
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-950/20 border border-amber-700/30 text-amber-400 text-xs">
        <MessageSquare size={12} />
        <span className="flex-1">{summary}</span>
        {needsRecipient ? (
          <span className="text-amber-600">Needs recipient</span>
        ) : url ? (
          <button
            onClick={() => { window.open(url, "_blank"); onExecuted?.("Sent"); }}
            className="px-2 py-0.5 rounded bg-amber-700/40 hover:bg-amber-700/60 text-amber-300 text-xs border border-amber-600/30"
          >Send</button>
        ) : null}
        <button onClick={() => { navigator.clipboard?.writeText(a.body); onCancelled?.(); }} className="px-2 py-0.5 rounded bg-neutral-700/40 text-neutral-400 text-xs">Copy</button>
      </div>
    );
  }

  if (a.type === "open_url") {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-950/20 border border-blue-700/30 text-blue-400 text-xs">
        <ExternalLink size={12} />
        <span className="flex-1 truncate">{a.url}</span>
        <button onClick={() => { window.open(a.url, "_blank"); onExecuted?.("Opened"); }} className="px-2 py-0.5 rounded bg-blue-700/40 hover:bg-blue-600/40 text-blue-300 text-xs border border-blue-600/30">Open</button>
      </div>
    );
  }

  return null;
}
