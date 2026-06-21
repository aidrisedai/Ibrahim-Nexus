import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConnectedGuild {
  connected: boolean;
  guildId?: string;
  guildName?: string;
}

const COMING_SOON = [
  {
    name: "Slack",
    description: "Moderate your Slack workspace with Nexus.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
        <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zm10.122 2.521a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zm-2.523 10.122a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" fill="currentColor"/>
      </svg>
    ),
    color: "text-[#E01E5A]",
    bg: "bg-[#E01E5A]/10",
  },
  {
    name: "Twitch",
    description: "Auto-mod your Twitch chat with AI.",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/>
      </svg>
    ),
    color: "text-[#9146FF]",
    bg: "bg-[#9146FF]/10",
  },
  {
    name: "Guilded",
    description: "Bot management for Guilded servers.",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 4.8l7.2 4.8v4.8L12 19.2l-7.2-4.8V9.6L12 4.8z"/>
      </svg>
    ),
    color: "text-[#F5C518]",
    bg: "bg-[#F5C518]/10",
  },
];

export default function Connect() {
  const navigate = useNavigate();
  const [discordConnected, setDiscordConnected] = useState(false);
  const [guild, setGuild] = useState<ConnectedGuild | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/discord/connected", { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.connected) {
          setDiscordConnected(true);
          setGuild(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden py-10">
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-indigo-500/8 rounded-full blur-[150px] pointer-events-none translate-x-1/2 translate-y-1/2" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <main className="z-10 w-full max-w-md px-6 flex flex-col gap-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight">Connect your platform</h1>
          <p className="text-muted-foreground text-sm">
            Link a community platform so Nexus knows where to work.
          </p>
        </div>

        {/* Discord — primary, connectable */}
        <div className={`rounded-2xl border p-4 flex items-center gap-4 transition-all ${
          discordConnected
            ? "border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20"
            : "border-[#5865F2]/40 bg-[#5865F2]/5"
        }`}>
          <div className="w-12 h-12 rounded-xl bg-[#5865F2] flex items-center justify-center flex-shrink-0 shadow-md shadow-[#5865F2]/30">
            <svg viewBox="0 0 24 24" fill="white" className="w-6 h-6">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm">Discord</p>
              {discordConnected && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {discordConnected && guild?.guildName
                ? `Linked to ${guild.guildName}`
                : "Moderate Discord servers with AI."}
            </p>
          </div>
          {loading ? (
            <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin flex-shrink-0" />
          ) : discordConnected ? (
            <Button
              size="sm"
              onClick={() => navigate("/discord/guilds")}
              className="flex-shrink-0 gap-1.5"
            >
              Continue <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          ) : (
            <Button
              size="sm"
              className="flex-shrink-0 bg-[#5865F2] hover:bg-[#4752C4] text-white border-0"
              onClick={() => { window.location.href = "/api/auth/discord"; }}
            >
              Connect
            </Button>
          )}
        </div>

        {/* Coming soon platforms */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-1">Coming soon</p>
          {COMING_SOON.map(platform => (
            <div
              key={platform.name}
              className="rounded-xl border border-border/40 bg-secondary/20 p-4 flex items-center gap-4 opacity-50 cursor-not-allowed"
            >
              <div className={`w-12 h-12 rounded-xl ${platform.bg} flex items-center justify-center flex-shrink-0 ${platform.color}`}>
                {platform.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{platform.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{platform.description}</p>
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground bg-secondary px-2 py-0.5 rounded-full flex-shrink-0">
                Soon
              </span>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground/50">
          More integrations are on the way.
        </p>
      </main>
    </div>
  );
}
