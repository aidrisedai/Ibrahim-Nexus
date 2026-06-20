import React, { useEffect, useState, useRef } from "react";
import { AlertTriangle, MessageSquare, ShieldAlert, RefreshCw } from "lucide-react";

type DiscordMsg = {
  id: string;
  channelName: string;
  authorName: string;
  authorDiscriminator: string;
  content: string;
  flagged: boolean;
  createdAt: string;
};

type Violation = {
  id: string;
  offenderName: string;
  offenderDiscriminator: string;
  ruleTitle: string;
  messageContent: string;
  actionTaken: string;
  channelName: string;
  createdAt: string;
};

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

function colorFor(name: string) {
  const colors = ["bg-blue-500","bg-emerald-500","bg-violet-500","bg-rose-500","bg-amber-500","bg-teal-500","bg-cyan-500","bg-fuchsia-500","bg-orange-500","bg-sky-500"];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
  return colors[h % colors.length];
}

function initials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

function actionBadge(action: string) {
  if (action.includes("Banned")) return "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400";
  if (action.includes("Kicked")) return "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400";
  if (action.includes("Timed out")) return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
  return "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-400";
}

export default function Monitor() {
  const [messages, setMessages] = useState<DiscordMsg[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  const [guildId, setGuildId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load(gid: string | null) {
    const qs = gid ? `?guildId=${gid}` : "";
    const [msgs, viols] = await Promise.all([
      fetch(`/api/monitor/messages${qs}`, { credentials: "include" }).then(r => r.json()),
      fetch(`/api/monitor/violations${qs}`, { credentials: "include" }).then(r => r.json()),
    ]);
    if (Array.isArray(msgs)) setMessages(msgs);
    if (Array.isArray(viols)) setViolations(viols);
  }

  useEffect(() => {
    fetch("/api/discord/connected", { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const gid = data?.guildId ?? null;
        setGuildId(gid);
        return load(gid);
      })
      .catch(() => load(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleRefresh() {
    setLoading(true);
    load(guildId).finally(() => setLoading(false));
  }

  const flaggedCount = messages.filter(m => m.flagged).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading monitor…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Activity Monitor</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Live server chat and AI-caught rule violations</p>
        </div>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-220px)] min-h-[500px]">

        {/* Server Chat Panel */}
        <div className="flex flex-col rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2.5 bg-secondary/20 flex-shrink-0">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Server Chat</span>
            {flaggedCount > 0 && (
              <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 px-2 py-0.5 rounded-full">
                <AlertTriangle className="w-3 h-3" />
                {flaggedCount} flagged
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
                <MessageSquare className="w-8 h-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">No messages yet.</p>
                <p className="text-xs text-muted-foreground/60">Messages from your Discord server will appear here.</p>
              </div>
            ) : (
              [...messages].reverse().map(msg => (
                <div
                  key={msg.id}
                  className={`flex gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                    msg.flagged
                      ? "bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40"
                      : "bg-secondary/20 hover:bg-secondary/40"
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full ${colorFor(msg.authorName)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5`}>
                    {initials(msg.authorName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold">{msg.authorName}</span>
                      <span className="text-[10px] text-muted-foreground/60">#{msg.authorDiscriminator}</span>
                      <span className="text-[10px] text-muted-foreground/50">in #{msg.channelName}</span>
                      <span className="text-[10px] text-muted-foreground/40 ml-auto">{timeAgo(msg.createdAt)}</span>
                    </div>
                    <p className={`text-sm mt-0.5 break-words ${msg.flagged ? "text-red-700 dark:text-red-400" : "text-foreground/80"}`}>
                      {msg.content}
                    </p>
                    {msg.flagged && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 dark:text-red-400 mt-1">
                        <AlertTriangle className="w-2.5 h-2.5" /> Flagged by AI
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Violations Panel */}
        <div className="flex flex-col rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2.5 bg-secondary/20 flex-shrink-0">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <span className="font-semibold text-sm">Rule Violations</span>
            {violations.length > 0 && (
              <span className="ml-auto text-[11px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 px-2 py-0.5 rounded-full">
                {violations.length} caught
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
            {violations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
                <ShieldAlert className="w-8 h-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">No violations logged yet.</p>
                <p className="text-xs text-muted-foreground/60">When the AI catches rule-breaking, it'll appear here.</p>
              </div>
            ) : (
              violations.map(v => (
                <div key={v.id} className="px-3 py-3 rounded-lg border border-border bg-secondary/10 hover:bg-secondary/20 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-full ${colorFor(v.offenderName)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                      {initials(v.offenderName)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold">{v.offenderName}</span>
                        <span className="text-[10px] text-muted-foreground/60">#{v.offenderDiscriminator}</span>
                        <span className="text-[10px] text-muted-foreground/50">in #{v.channelName}</span>
                        <span className="text-[10px] text-muted-foreground/40 ml-auto">{timeAgo(v.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                          {v.ruleTitle}
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${actionBadge(v.actionTaken)}`}>
                          {v.actionTaken}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground/70 mt-1.5 line-clamp-2 break-words italic">
                        "{v.messageContent}"
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
