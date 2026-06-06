import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, Terminal, Shield, MessageSquare, Settings as SettingsIcon, Users } from "lucide-react";

const NAV_LINKS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Commands", href: "/dashboard/commands", icon: Terminal },
  { name: "Moderation", href: "/dashboard/moderation", icon: Shield },
  { name: "Welcome", href: "/dashboard/welcome", icon: MessageSquare },
  { name: "Team", href: "/dashboard/team", icon: Users },
  { name: "Settings", href: "/dashboard/settings", icon: SettingsIcon },
];

const MOCK_SERVERS = [
  { name: "Pixel Pals", color: "bg-blue-500" },
  { name: "Crypto Traders", color: "bg-green-500" },
  { name: "Design Club", color: "bg-pink-500" },
];

export default function DashboardLayout() {
  const location = useLocation();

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

        <div className="mt-auto p-6">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Connected Servers
          </h3>
          <div className="space-y-3">
            {MOCK_SERVERS.map((server, i) => (
              <div key={i} className="flex items-center space-x-3 opacity-80 hover:opacity-100 transition-opacity cursor-pointer">
                <div className={`w-6 h-6 rounded-full ${server.color} flex-shrink-0`} />
                <span className="text-sm font-medium truncate">{server.name}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        {/* Ambient glow in main area */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/2" />
        <div className="p-8 max-w-6xl mx-auto min-h-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
