import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

const MOCK_COMMANDS = [
  { name: "/help", response: "Shows list of commands", created: "Oct 12, 2023", enabled: true },
  { name: "/rules", response: "Displays server rules", created: "Oct 12, 2023", enabled: true },
  { name: "/ticket", response: "Creates a support ticket", created: "Oct 15, 2023", enabled: true },
  { name: "/ping", response: "Pong! 42ms", created: "Nov 02, 2023", enabled: false },
  { name: "/role", response: "Assigns a self-role", created: "Dec 05, 2023", enabled: true },
];

export default function Commands() {
  const [commands, setCommands] = useState(MOCK_COMMANDS);

  const toggleCommand = (index: number) => {
    const newCommands = [...commands];
    newCommands[index].enabled = !newCommands[index].enabled;
    setCommands(newCommands);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Custom Commands</h1>
          <p className="text-muted-foreground mt-1">Manage what Nexus responds to in your server.</p>
        </div>
        <Button>Add Command</Button>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">Command</th>
                <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">Response</th>
                <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">Created</th>
                <th className="px-6 py-4 text-sm font-semibold text-muted-foreground text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {commands.map((cmd, i) => (
                <tr key={cmd.name} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm font-bold bg-secondary/80 px-2 py-1 rounded">{cmd.name}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground max-w-[300px] truncate">
                    {cmd.response}
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {cmd.created}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end">
                      <Switch 
                        checked={cmd.enabled}
                        onCheckedChange={() => toggleCommand(i)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
