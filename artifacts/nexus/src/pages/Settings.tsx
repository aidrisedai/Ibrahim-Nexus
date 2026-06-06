import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function Settings() {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure bot preferences and server integration.</p>
      </div>

      <div className="space-y-6">
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-lg mb-4">General Configuration</h3>
          
          <div className="space-y-2">
            <Label>Bot Command Prefix</Label>
            <Input defaultValue="/" className="max-w-[150px]" />
            <p className="text-xs text-muted-foreground">Characters required before a command.</p>
          </div>
          
          <div className="pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Command Notifications</Label>
                <p className="text-sm text-muted-foreground">Send DM when a user executes an admin command.</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Auto-Update Logs</Label>
                <p className="text-sm text-muted-foreground">Automatically post changelogs in #updates channel.</p>
              </div>
              <Switch />
            </div>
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
