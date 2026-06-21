import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Circle, Eye, EyeOff, Loader2, Trash2 } from "lucide-react";

function BotTokenSection() {
  const [hasToken, setHasToken] = useState(false);
  const [status, setStatus] = useState<"connected" | "connecting" | "disconnected" | "error">("disconnected");
  const [token, setToken] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/bot/config", { credentials: "include" })
      .then(r => r.json())
      .then(d => { setHasToken(d.hasToken); setStatus(d.status); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    if (!token.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/bot/config", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to connect");
      setHasToken(true);
      setStatus("connected");
      setToken("");
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    setRemoving(true);
    setError(null);
    setSuccess(false);
    try {
      await fetch("/api/bot/config", { method: "DELETE", credentials: "include" });
      setHasToken(false);
      setStatus("disconnected");
      setToken("");
    } finally {
      setRemoving(false);
    }
  }

  const statusColor = {
    connected: "text-green-600 dark:text-green-400",
    connecting: "text-amber-500",
    disconnected: "text-muted-foreground",
    error: "text-destructive",
  }[status];

  const statusLabel = {
    connected: "Connected",
    connecting: "Connecting…",
    disconnected: "Not connected",
    error: "Connection error",
  }[status];

  return (
    <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-bold text-lg">Discord Bot</h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            Connect your bot to monitor messages and enforce rules in real time.
          </p>
        </div>
        {!loading && (
          <div className={`flex items-center gap-1.5 text-sm font-medium flex-shrink-0 ${statusColor}`}>
            {status === "connected"
              ? <CheckCircle2 className="w-4 h-4" />
              : status === "connecting"
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Circle className="w-4 h-4" />}
            {statusLabel}
          </div>
        )}
      </div>

      {hasToken && status === "connected" ? (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/40">
          <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
          <p className="text-sm text-green-700 dark:text-green-400">
            Your bot is connected and actively monitoring your Discord server.
          </p>
        </div>
      ) : null}

      {success && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/40">
          <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
          <p className="text-sm text-green-700 dark:text-green-400">Bot connected successfully!</p>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="bot-token">
          {hasToken ? "Replace bot token" : "Bot token"}
        </Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              id="bot-token"
              type={show ? "text" : "password"}
              placeholder={hasToken ? "Paste new token to replace…" : "Paste your bot token here…"}
              value={token}
              onChange={e => setToken(e.target.value)}
              className="pr-10 font-mono text-sm"
              onKeyDown={e => e.key === "Enter" && handleSave()}
            />
            <button
              type="button"
              onClick={() => setShow(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <Button onClick={handleSave} disabled={!token.trim() || saving}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : hasToken ? "Replace" : "Connect"}
          </Button>
          {hasToken && (
            <Button variant="outline" onClick={handleRemove} disabled={removing} className="text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/10">
              {removing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </Button>
          )}
        </div>
        <div className="text-xs text-muted-foreground space-y-1 pt-1">
          <p>Find your token at <a href="https://discord.com/developers/applications" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">discord.com/developers/applications</a> → your app → <strong>Bot</strong> → Reset Token.</p>
          <p>Also enable <strong>Server Members Intent</strong> and <strong>Message Content Intent</strong> on the Bot page.</p>
        </div>
      </div>
    </div>
  );
}

export default function Settings() {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure bot preferences and server integration.</p>
      </div>

      <div className="space-y-6">
        <BotTokenSection />

        <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-lg mb-4">General Configuration</h3>
          <div className="space-y-2">
            <Label>Bot Command Prefix</Label>
            <Input defaultValue="/" className="max-w-[150px]" />
            <p className="text-xs text-muted-foreground">Characters required before a command.</p>
          </div>
        </div>

        <div className="border border-destructive/30 bg-destructive/5 rounded-xl p-6 shadow-sm">
          <h3 className="font-bold text-lg text-destructive mb-2">Danger Zone</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Removing the bot will clear all your custom configurations, commands, and moderation settings.
          </p>
          <Button variant="outline" className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors">
            Remove Bot from Server
          </Button>
        </div>
      </div>
    </div>
  );
}
