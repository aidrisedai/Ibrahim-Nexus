import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function Welcome() {
  const [enabled, setEnabled] = useState(true);
  const [message, setMessage] = useState("Welcome {user} to {server}! 🎉 Make sure to read the #rules and enjoy your stay.");

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome Messages</h1>
          <p className="text-muted-foreground mt-1">Greet new members automatically when they join.</p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium">Enable</span>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
            <div className="space-y-2">
              <Label>Welcome Channel</Label>
              <Select defaultValue="general">
                <SelectTrigger>
                  <SelectValue placeholder="Select a channel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general"># general</SelectItem>
                  <SelectItem value="welcome"># welcome</SelectItem>
                  <SelectItem value="lounge"># lounge</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Message Template</Label>
                <span className="text-xs text-muted-foreground">Variables: {"{user}, {server}"}</span>
              </div>
              <Textarea 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-[150px] resize-none"
              />
            </div>
            
            <Button className="w-full">Save Configuration</Button>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Preview</h3>
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
            <div className="flex space-x-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="13" rx="3" />
                  <path d="M8 21l4-5 4 5" />
                </svg>
              </div>
              <div>
                <div className="flex items-baseline space-x-2">
                  <span className="font-bold text-foreground">Nexus Bot</span>
                  <span className="text-[10px] bg-primary/20 text-primary px-1 rounded uppercase font-bold">Bot</span>
                  <span className="text-xs text-muted-foreground">Today at 10:42 AM</span>
                </div>
                <div className="mt-1 text-sm leading-relaxed">
                  {message.replace("{user}", "@JohnDoe").replace("{server}", "Pixel Pals")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
