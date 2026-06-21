import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle2, ArrowRight, Shield } from "lucide-react";

const CLIENT_ID = "1515484582860816395";
const BOT_PERMISSIONS = "1099588705582";

interface Guild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  approximate_member_count?: number;
  permissions: string;
}

function guildIconUrl(guild: Guild): string | null {
  if (!guild.icon) return null;
  return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=64`;
}

function botInviteUrl(guildId: string) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    permissions: BOT_PERMISSIONS,
    scope: "bot",
    guild_id: guildId,
    disable_guild_select: "true",
  });
  return `https://discord.com/api/oauth2/authorize?${params}`;
}

function GuildAvatar({ guild, size = "md" }: { guild: Guild; size?: "md" | "lg" }) {
  const iconUrl = guildIconUrl(guild);
  const cls = size === "lg" ? "w-14 h-14 rounded-2xl text-xl" : "w-10 h-10 rounded-xl text-sm";
  return (
    <div className={`${cls} bg-secondary flex-shrink-0 overflow-hidden flex items-center justify-center font-bold`}>
      {iconUrl ? (
        <img src={iconUrl} alt={guild.name} className="w-full h-full object-cover" />
      ) : (
        <span className="text-muted-foreground">{guild.name.slice(0, 2).toUpperCase()}</span>
      )}
    </div>
  );
}

export default function DiscordGuilds() {
  const navigate = useNavigate();
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [inviteGuild, setInviteGuild] = useState<Guild | null>(null);
  const [invited, setInvited] = useState(false);

  useEffect(() => {
    fetch("/api/discord/guilds", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to load servers");
        }
        return res.json();
      })
      .then((data) => setGuilds(data.guilds ?? []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSelect(guild: Guild) {
    setSelecting(guild.id);
    try {
      const res = await fetch("/api/discord/guild", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guildId: guild.id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to connect server");
      }
      setInviteGuild(guild);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSelecting(null);
    }
  }

  function handleInvite() {
    if (!inviteGuild) return;
    window.open(botInviteUrl(inviteGuild.id), "_blank", "noopener,noreferrer");
    setInvited(true);
  }

  if (inviteGuild) {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden py-10">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-indigo-500/8 rounded-full blur-[150px] pointer-events-none translate-x-1/2 translate-y-1/2" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

        <main className="z-10 w-full max-w-md px-6 flex flex-col gap-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-[#5865F2] rounded-2xl shadow-lg shadow-[#5865F2]/30 mx-auto mb-2">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">Invite the Nexus bot</h1>
            <p className="text-muted-foreground text-sm">
              The bot needs to join your server to read messages and enforce rules.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <GuildAvatar guild={inviteGuild} size="lg" />
              <div>
                <div className="font-semibold">{inviteGuild.name}</div>
                {inviteGuild.approximate_member_count != null && (
                  <div className="text-xs text-muted-foreground">
                    {inviteGuild.approximate_member_count.toLocaleString()} members
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 text-sm text-muted-foreground border-t border-border pt-4">
              <p className="font-medium text-foreground text-xs uppercase tracking-wide mb-1">What the bot can do</p>
              {[
                "Read messages in your channels",
                "Detect and flag rule violations",
                "Warn, timeout, kick, or ban members",
                "Post moderation alerts",
              ].map((perm) => (
                <div key={perm} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-xs">{perm}</span>
                </div>
              ))}
            </div>

            <Button
              onClick={handleInvite}
              className="w-full gap-2"
              variant={invited ? "outline" : "default"}
            >
              {invited ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Bot invited — click again to re-open
                  <ExternalLink className="w-3.5 h-3.5 ml-auto opacity-50" />
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 opacity-90">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
                  </svg>
                  Invite Nexus to {inviteGuild.name}
                  <ExternalLink className="w-3.5 h-3.5 ml-auto opacity-60" />
                </>
              )}
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              onClick={() => navigate("/dashboard/moderation?setup=1")}
              disabled={!invited}
              className="w-full gap-2"
              variant={invited ? "default" : "outline"}
            >
              Continue to dashboard
              <ArrowRight className="w-4 h-4" />
            </Button>
            {!invited && (
              <p className="text-center text-xs text-muted-foreground">
                Invite the bot first, then continue
              </p>
            )}
            {invited && (
              <button
                onClick={() => navigate("/dashboard/moderation?setup=1")}
                className="text-xs text-center text-muted-foreground hover:text-foreground transition-colors"
              >
                Skip for now
              </button>
            )}
          </div>

          <button
            onClick={() => setInviteGuild(null)}
            className="text-sm text-center text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Pick a different server
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden py-10">
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-indigo-500/8 rounded-full blur-[150px] pointer-events-none translate-x-1/2 translate-y-1/2" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <main className="z-10 w-full max-w-xl px-6 flex flex-col gap-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-[#5865F2] rounded-2xl shadow-lg shadow-[#5865F2]/30 mx-auto mb-2">
            <svg viewBox="0 0 24 24" fill="white" className="w-6 h-6">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Pick your Discord server</h1>
          <p className="text-muted-foreground text-sm">
            Choose a server where you have admin permissions to deploy Nexus.
          </p>
        </div>

        {loading && (
          <div className="flex flex-col items-center gap-3 py-12">
            <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <p className="text-sm text-muted-foreground">Loading your servers…</p>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive text-center">
            {error}
          </div>
        )}

        {!loading && !error && guilds.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-10 px-4 rounded-xl border border-dashed border-border/60 bg-secondary/20 text-center">
            <p className="text-sm font-semibold text-muted-foreground">No servers found</p>
            <p className="text-xs text-muted-foreground/60">
              You need to be an admin of a Discord server to deploy Nexus.
            </p>
          </div>
        )}

        {!loading && guilds.length > 0 && (
          <div className="flex flex-col gap-2">
            {guilds.map((guild) => {
              const isSelecting = selecting === guild.id;
              return (
                <button
                  key={guild.id}
                  onClick={() => handleSelect(guild)}
                  disabled={!!selecting}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-border text-left transition-all duration-150 disabled:opacity-60"
                >
                  <GuildAvatar guild={guild} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">{guild.name}</div>
                    {guild.approximate_member_count != null && (
                      <div className="text-xs text-muted-foreground">
                        {guild.approximate_member_count.toLocaleString()} members
                      </div>
                    )}
                  </div>
                  {isSelecting ? (
                    <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin flex-shrink-0" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            onClick={() => navigate("/select")}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back
          </button>
          <button
            onClick={() => { window.location.href = "/api/auth/discord"; }}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Reconnect Discord ↺
          </button>
        </div>
      </main>
    </div>
  );
}
