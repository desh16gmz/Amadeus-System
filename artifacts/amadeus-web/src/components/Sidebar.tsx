import { Link, useLocation } from "wouter";
import {
  MessageCircle, CheckSquare, Clock, BarChart2, Home, Gamepad2,
  Timer, DollarSign, ShoppingBag, Settings, StickyNote, X, Menu
} from "lucide-react";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { formatDivergence } from "@/lib/worldline";

const NAV = [
  { to: "/", icon: MessageCircle, label: "Chat" },
  { to: "/hub", icon: Home, label: "Hub" },
  { to: "/tasks", icon: CheckSquare, label: "Tasks" },
  { to: "/timeline", icon: Clock, label: "Timeline" },
  { to: "/stats", icon: BarChart2, label: "Stats" },
  { to: "/pokemon", icon: Gamepad2, label: "Companion" },
  { to: "/timer", icon: Timer, label: "Timer" },
  { to: "/finance", icon: DollarSign, label: "Finance" },
  { to: "/store", icon: ShoppingBag, label: "Store" },
  { to: "/notes", icon: StickyNote, label: "Notes" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

function NavItem({ to, icon: Icon, label, onClick }: { to: string; icon: React.ElementType; label: string; onClick?: () => void }) {
  const [location] = useLocation();
  const isActive = to === "/" ? location === "/" : location.startsWith(to);
  return (
    <Link href={to} onClick={onClick}>
      <div className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors cursor-pointer ${isActive ? "nav-active" : "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--foreground))]"}`}>
        <Icon size={16} />
        <span>{label}</span>
      </div>
    </Link>
  );
}

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { economy, worldline, sessions, currentSessionId, createSession, switchSession, deleteSession } = useAmadeus();

  return (
    <aside className="flex flex-col h-full bg-[hsl(var(--sidebar))] border-r border-[hsl(var(--sidebar-border))] w-56 flex-shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[hsl(var(--sidebar-border))]">
        <div>
          <div className="font-mono font-bold text-[hsl(var(--primary))] text-glow-cyan text-sm tracking-widest">AMADEUS</div>
          <div className="text-[10px] text-[hsl(var(--muted-foreground))] font-mono">{formatDivergence(worldline.divergence)}</div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs font-mono text-amber-400">{economy.tokens}t</span>
          {onClose && (
            <button onClick={onClose} className="p-1 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] ml-1">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-2">
        {NAV.map(({ to, icon, label }) => (
          <NavItem key={to} to={to} icon={icon} label={label} onClick={onClose} />
        ))}
      </nav>

      {/* Footer — sessions */}
      <div className="border-t border-[hsl(var(--sidebar-border))] px-3 py-2 max-h-40 overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-[hsl(var(--muted-foreground))] font-mono uppercase tracking-wide">Sessions</span>
          <button onClick={createSession} className="text-[hsl(var(--primary))] hover:opacity-80 text-xs">+</button>
        </div>
        {sessions.slice(0, 8).map((s) => (
          <div
            key={s.id}
            onClick={() => { switchSession(s.id); onClose?.(); }}
            className={`flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer ${s.id === currentSessionId ? "bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))]" : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--sidebar-accent))]"}`}
          >
            <span className="truncate flex-1">{s.title}</span>
            <button onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }} className="ml-1 opacity-40 hover:opacity-80 text-red-400">×</button>
          </div>
        ))}
      </div>

      {/* Worldline bar */}
      <div className="px-3 pb-3">
        <div className="text-[10px] text-[hsl(var(--muted-foreground))] font-mono mb-1 flex justify-between">
          <span>{worldline.label}</span>
          <span>{formatDivergence(worldline.divergence)}</span>
        </div>
        <div className="h-1 rounded-full bg-[hsl(var(--muted))] overflow-hidden">
          <div
            className="h-full divergence-bar transition-all duration-1000"
            style={{ width: `${Math.min(100, (worldline.divergence / 1.048596) * 100)}%` }}
          />
        </div>
      </div>
    </aside>
  );
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="p-2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
      <Menu size={20} />
    </button>
  );
}
