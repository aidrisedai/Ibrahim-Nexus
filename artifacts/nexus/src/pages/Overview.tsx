import React from "react";
import { Activity, Server, TerminalSquare, ShieldAlert } from "lucide-react";

export default function Overview() {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
        <div className="flex items-center space-x-2 bg-secondary/50 px-3 py-1.5 rounded-full border border-border/50">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-medium">Nexus is online</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center space-x-2 text-muted-foreground mb-3">
            <Server className="w-4 h-4" />
            <span className="text-sm font-medium">Total Servers</span>
          </div>
          <div className="text-3xl font-bold">0</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center space-x-2 text-muted-foreground mb-3">
            <TerminalSquare className="w-4 h-4" />
            <span className="text-sm font-medium">Commands Run</span>
          </div>
          <div className="text-3xl font-bold">0</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center space-x-2 text-muted-foreground mb-3">
            <ShieldAlert className="w-4 h-4" />
            <span className="text-sm font-medium">Messages Moderated</span>
          </div>
          <div className="text-3xl font-bold">0</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center space-x-2 text-muted-foreground mb-3">
            <Activity className="w-4 h-4" />
            <span className="text-sm font-medium">Active Users</span>
          </div>
          <div className="text-3xl font-bold">0</div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">Recent Activity</h2>
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
              <Activity className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">No activity yet</p>
            <p className="text-xs text-muted-foreground/60 max-w-xs">
              Once your bot is connected to a server, actions will appear here.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
