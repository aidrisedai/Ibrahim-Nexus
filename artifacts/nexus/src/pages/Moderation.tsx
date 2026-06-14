import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, ShieldAlert, Save, GripVertical, ArrowRight, CheckCircle2 } from "lucide-react";

const MOD_FEATURES = [
  { id: "spam", title: "Spam Detection", desc: "Automatically delete rapidly repeated messages.", defaultEnabled: true },
  { id: "links", title: "Link Filtering", desc: "Block unauthorized Discord invites and malicious links.", defaultEnabled: true },
  { id: "badwords", title: "Bad Word Filter", desc: "Delete messages containing banned words.", defaultEnabled: false },
  { id: "raid", title: "Anti-Raid Mode", desc: "Prevent mass joins and mention spam during a raid.", defaultEnabled: false },
  { id: "slow", title: "Smart Slow Mode", desc: "Dynamically adjust slow mode based on chat activity.", defaultEnabled: true },
];

const ACTIONS = [
  { value: "warn", label: "⚠️ Warn" },
  { value: "timeout", label: "⏱️ Timeout" },
  { value: "kick", label: "👢 Kick" },
  { value: "ban", label: "🔨 Ban" },
];

const TIMEOUT_OPTS = [
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 60, label: "1 hour" },
  { value: 180, label: "3 hours" },
  { value: 720, label: "12 hours" },
  { value: 1440, label: "1 day" },
  { value: 10080, label: "1 week" },
];

const DEFAULT_TIERS = [
  { offenseCount: 1, action: "warn", durationMinutes: null },
  { offenseCount: 2, action: "timeout", durationMinutes: 60 },
  { offenseCount: 3, action: "kick", durationMinutes: null },
  { offenseCount: 4, action: "ban", durationMinutes: null },
];

type Rule = { id: string; ruleNumber: number; title: string; description: string };
type Tier = { offenseCount: number; action: string; durationMinutes: number | null };

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export default function Moderation() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isSetup = searchParams.get("setup") === "1";

  const [toggles, setToggles] = useState<Record<string, boolean>>(
    Object.fromEntries(MOD_FEATURES.map((f) => [f.id, f.defaultEnabled]))
  );

  const [rules, setRules] = useState<Rule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(true);

  const [tiers, setTiers] = useState<Tier[]>(DEFAULT_TIERS);
  const [tiersLoading, setTiersLoading] = useState(true);
  const [tiersSaving, setTiersSaving] = useState(false);
  const [tiersSaved, setTiersSaved] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formError, setFormError] = useState("");
  const [formSaving, setFormSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    try {
      const r = await fetch("/api/rules", { credentials: "include" });
      if (r.ok) {
        const data = await r.json();
        setRules(data.sort((a: Rule, b: Rule) => a.ruleNumber - b.ruleNumber));
      }
    } finally {
      setRulesLoading(false);
    }
  }, []);

  const loadTiers = useCallback(async () => {
    try {
      const r = await fetch("/api/punishment-tiers", { credentials: "include" });
      if (r.ok) {
        const data: Tier[] = await r.json();
        if (data.length > 0) {
          setTiers(data.sort((a, b) => a.offenseCount - b.offenseCount));
        }
      }
    } finally {
      setTiersLoading(false);
    }
  }, []);

  useEffect(() => { loadRules(); loadTiers(); }, [loadRules, loadTiers]);

  function openAdd() {
    setEditingRule(null);
    setFormTitle("");
    setFormDesc("");
    setFormError("");
    setDialogOpen(true);
  }

  function openEdit(rule: Rule) {
    setEditingRule(rule);
    setFormTitle(rule.title);
    setFormDesc(rule.description);
    setFormError("");
    setDialogOpen(true);
  }

  async function handleSaveRule() {
    if (!formTitle.trim()) { setFormError("Title is required."); return; }
    if (!formDesc.trim()) { setFormError("Description is required."); return; }
    setFormSaving(true);
    setFormError("");
    try {
      const url = editingRule ? `/api/rules/${editingRule.id}` : "/api/rules";
      const method = editingRule ? "PUT" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title: formTitle, description: formDesc }),
      });
      if (!r.ok) {
        const d = await r.json();
        setFormError(d.error ?? "Failed to save.");
        return;
      }
      setDialogOpen(false);
      await loadRules();
    } finally {
      setFormSaving(false);
    }
  }

  async function handleDeleteRule(id: string) {
    await fetch(`/api/rules/${id}`, { method: "DELETE", credentials: "include" });
    setDeleteId(null);
    await loadRules();
  }

  function updateTier(idx: number, patch: Partial<Tier>) {
    setTiers((prev) => prev.map((t, i) => i === idx ? { ...t, ...patch } : t));
    setTiersSaved(false);
  }

  async function saveTiers() {
    setTiersSaving(true);
    try {
      const r = await fetch("/api/punishment-tiers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(tiers),
      });
      if (r.ok) setTiersSaved(true);
    } finally {
      setTiersSaving(false);
    }
  }

  function addTier() {
    const next = tiers.length + 1;
    setTiers((prev) => [...prev, { offenseCount: next, action: "warn", durationMinutes: null }]);
    setTiersSaved(false);
  }

  function removeTier(idx: number) {
    setTiers((prev) => prev.filter((_, i) => i !== idx).map((t, i) => ({ ...t, offenseCount: i + 1 })));
    setTiersSaved(false);
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl">
      {isSetup && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-sm">Server connected! Next: set your rules &amp; punishments</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Define what members must follow and what happens when they break a rule. When you're ready, continue to payment.
              </p>
            </div>
          </div>
          <Button onClick={() => navigate("/checkout")} className="gap-2 shrink-0">
            Continue to Payment <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Moderation</h1>
        <p className="text-muted-foreground mt-1">Keep your community safe with automated filters, rules, and punishments.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MOD_FEATURES.map((feature) => (
          <div key={feature.id} className="bg-card border border-border rounded-xl p-6 flex flex-col justify-between shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg">{feature.title}</h3>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed pr-6">{feature.desc}</p>
              </div>
              <Switch
                checked={toggles[feature.id]}
                onCheckedChange={(c) => setToggles((prev) => ({ ...prev, [feature.id]: c }))}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
        <h3 className="font-bold text-lg mb-2">Banned Words</h3>
        <p className="text-sm text-muted-foreground mb-4">Messages containing these words will be deleted automatically if the Bad Word Filter is enabled. Separate words with commas.</p>
        <Textarea
          className="min-h-[120px] font-mono text-sm resize-none mb-4 bg-background"
          defaultValue="nugget, spam, buyfollowers, freepoints"
        />
        <div className="flex justify-end">
          <Button>Save Words</Button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" />
              Server Rules
            </h3>
            <p className="text-sm text-muted-foreground mt-1">Define the rules all members must follow. These are enforced by the bot.</p>
          </div>
          <Button size="sm" onClick={openAdd} className="gap-2">
            <Plus className="w-4 h-4" /> Add Rule
          </Button>
        </div>

        {rulesLoading ? (
          <div className="text-sm text-muted-foreground py-6 text-center">Loading rules…</div>
        ) : rules.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground text-sm">
            No rules yet. Click <span className="font-medium text-foreground">Add Rule</span> to get started.
          </div>
        ) : (
          <div className="space-y-3">
            {rules.map((rule) => (
              <div key={rule.id} className="flex items-start gap-4 rounded-lg border border-border bg-background/50 p-4">
                <GripVertical className="w-4 h-4 text-muted-foreground mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">
                    Rule {rule.ruleNumber}: {rule.title}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{rule.description}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(rule)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(rule.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-bold text-lg">Punishment Escalation</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Set what happens when a member breaks a rule repeatedly. Offenses stack across all rules.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={addTier} className="gap-2">
              <Plus className="w-4 h-4" /> Add Tier
            </Button>
            <Button size="sm" onClick={saveTiers} disabled={tiersSaving || tiersLoading} className="gap-2">
              <Save className="w-4 h-4" />
              {tiersSaving ? "Saving…" : tiersSaved ? "Saved ✓" : "Save"}
            </Button>
          </div>
        </div>

        {tiersLoading ? (
          <div className="text-sm text-muted-foreground py-6 text-center">Loading…</div>
        ) : (
          <div className="space-y-3">
            {tiers.map((tier, idx) => (
              <div key={idx} className="flex items-center gap-3 rounded-lg border border-border bg-background/50 p-4 flex-wrap">
                <div className="w-24 shrink-0">
                  <p className="text-xs text-muted-foreground mb-1">Offense</p>
                  <p className="font-semibold text-sm">
                    {idx === tiers.length - 1 && tiers.length > 1
                      ? `${ordinal(tier.offenseCount)}+`
                      : ordinal(tier.offenseCount)}
                  </p>
                </div>

                <div className="flex-1 min-w-[140px]">
                  <Label className="text-xs text-muted-foreground mb-1 block">Action</Label>
                  <Select
                    value={tier.action}
                    onValueChange={(v) => updateTier(idx, { action: v, durationMinutes: v === "timeout" ? 60 : null })}
                  >
                    <SelectTrigger className="h-9 bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTIONS.map((a) => (
                        <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {tier.action === "timeout" && (
                  <div className="flex-1 min-w-[140px]">
                    <Label className="text-xs text-muted-foreground mb-1 block">Duration</Label>
                    <Select
                      value={String(tier.durationMinutes ?? 60)}
                      onValueChange={(v) => updateTier(idx, { durationMinutes: Number(v) })}
                    >
                      <SelectTrigger className="h-9 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIMEOUT_OPTS.map((o) => (
                          <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:text-destructive shrink-0"
                  disabled={tiers.length <= 1}
                  onClick={() => removeTier(idx)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          The last tier acts as a catch-all for any offense beyond the listed count.
        </p>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRule ? "Edit Rule" : "Add Rule"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="rule-title">Rule title</Label>
              <Input
                id="rule-title"
                placeholder="e.g. No hate speech"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-desc">Description</Label>
              <Textarea
                id="rule-desc"
                placeholder="Explain what this rule means and what breaks it…"
                className="resize-none min-h-[100px]"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
              />
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveRule} disabled={formSaving}>
              {formSaving ? "Saving…" : editingRule ? "Save Changes" : "Add Rule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Rule</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Are you sure you want to delete this rule? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && handleDeleteRule(deleteId)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
