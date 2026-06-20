import React, { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, Terminal, Shield, MessageSquare, Settings as SettingsIcon, Users, Hash, Activity } from "lucide-react";

const NAV_LINKS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Monitor", href: "/dashboard/monitor", icon: Activity },
  { name: "Chat", href: "/dashboard/chat", icon: Hash },
  { name: "Commands", href: "/dashboard/commands", icon: Terminal },
  { name: "Moderation", href: "/dashboard/moderation", icon: Shield },
  { name: "Welcome", href: "/dashboard/welcome", icon: MessageSquare },
  { name: "Team", href: "/dashboard/team", icon: Users },
  { name: "Settings", href: "/dashboard/settings", icon: SettingsIcon },
];

interface ConnectedGuild {
  connected: boolean;
  guildId?: string;
  guildName?: string;
  guildIcon?: string | null;
  memberCount?: number | null;
}

export default function DashboardLayout() {
  const location = useLocation();
  const [guild, setGuild] = useState<ConnectedGuild | null>(null);

  useEffect(() => {
    fetch("/api/discord/connected", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { if (data) setGuild(data); })
      .catch(() => {});
  }, []);

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[240px] flex-shrink-0 flex flex-col border-r border-border bg-sidebar text-sidebar-foreground">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="13" rx="3" />
                <path d="M8 21l4-5 4 5" />
                <circle cx="8.5" cy="9.5" r="1" fill="white" stroke="none" />
                <circle cx="15.5" cy="9.5" r="1" fill="white" stroke="none" />
              </svg>
            </div>
            <span className="font-bold tracking-widest text-lg">NEXUS</span>
          </div>

          {guild?.connected && (
            <div className="flex items-center gap-2.5 mb-6 px-3 py-2.5 rounded-xl bg-secondary/50 border border-border/50">
              <div className="w-7 h-7 rounded-lg bg-[#5865F2] flex-shrink-0 overflow-hidden flex items-center justify-center">
                {guild.guildIcon ? (
                  <img
                    src={`https://cdn.discordapp.com/icons/${guild.guildId}/${guild.guildIcon}.png?size=32`}
                    alt={guild.guildName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
                  </svg>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{guild.guildName}</p>
                <p className="text-[10px] text-muted-foreground">
                  {guild.memberCount != null
                    ? `${guild.memberCount.toLocaleString()} members`
                    : "Discord"}
                </p>
              </div>
            </div>
          )}

          <nav className="space-y-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.name}
                  to={link.href}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? "bg-secondary text-secondary-foreground font-medium"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
        {/* Ambient glow in main area */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/2" />
        <div className="p-8 max-w-6xl mx-auto min-h-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
