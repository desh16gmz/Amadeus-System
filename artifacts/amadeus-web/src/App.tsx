import { Router, Route, Switch } from "wouter";
import { AmadeusProvider } from "@/contexts/AmadeusContext";
import { Sidebar, MobileMenuButton } from "@/components/Sidebar";
import { ChatPage } from "@/pages/ChatPage";
import { TasksPage } from "@/pages/TasksPage";
import { HubPage } from "@/pages/HubPage";
import { TimelinePage } from "@/pages/TimelinePage";
import { StatsPage } from "@/pages/StatsPage";
import { PokemonPage } from "@/pages/PokemonPage";
import { TimerPage } from "@/pages/TimerPage";
import { FinancePage } from "@/pages/FinancePage";
import { StorePage } from "@/pages/StorePage";
import { NotesPage } from "@/pages/NotesPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { useState, useEffect } from "react";

const BASE = (import.meta.env.BASE_URL ?? "/amadeus-web/").replace(/\/$/, "");

function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-[hsl(var(--background))] scanlines">
      {/* Desktop sidebar */}
      {!isMobile && <Sidebar />}

      {/* Mobile sidebar overlay */}
      {isMobile && sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="fixed left-0 top-0 h-full z-50">
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </div>
        </>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {isMobile && (
          <div className="flex items-center gap-2 px-3 py-2 border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] backdrop-blur">
            <MobileMenuButton onClick={() => setSidebarOpen(true)} />
            <div className="font-mono text-[hsl(var(--primary))] text-sm font-bold tracking-widest">AMADEUS</div>
          </div>
        )}
        <main className="flex-1 overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router base={BASE}>
      <AmadeusProvider>
        <Layout>
          <Switch>
            <Route path="/" component={ChatPage} />
            <Route path="/hub" component={HubPage} />
            <Route path="/tasks" component={TasksPage} />
            <Route path="/timeline" component={TimelinePage} />
            <Route path="/stats" component={StatsPage} />
            <Route path="/pokemon" component={PokemonPage} />
            <Route path="/timer" component={TimerPage} />
            <Route path="/finance" component={FinancePage} />
            <Route path="/store" component={StorePage} />
            <Route path="/notes" component={NotesPage} />
            <Route path="/settings" component={SettingsPage} />
          </Switch>
        </Layout>
      </AmadeusProvider>
    </Router>
  );
}
