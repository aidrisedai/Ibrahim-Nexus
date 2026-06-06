import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const MOD_FEATURES = [
  { id: "spam", title: "Spam Detection", desc: "Automatically delete rapidly repeated messages.", defaultEnabled: true },
  { id: "links", title: "Link Filtering", desc: "Block unauthorized Discord invites and malicious links.", defaultEnabled: true },
  { id: "badwords", title: "Bad Word Filter", desc: "Delete messages containing banned words.", defaultEnabled: false },
  { id: "raid", title: "Anti-Raid Mode", desc: "Prevent mass joins and mention spam during a raid.", defaultEnabled: false },
  { id: "slow", title: "Smart Slow Mode", desc: "Dynamically adjust slow mode based on chat activity.", defaultEnabled: true },
];

export default function Moderation() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(
    Object.fromEntries(MOD_FEATURES.map(f => [f.id, f.defaultEnabled]))
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Moderation</h1>
        <p className="text-muted-foreground mt-1">Keep your community safe with automated filters.</p>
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
                onCheckedChange={(c) => setToggles(prev => ({ ...prev, [feature.id]: c }))}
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
    </div>
  );
}
