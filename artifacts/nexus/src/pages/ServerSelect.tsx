import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const SERVERS = [
  {
    name: "Pixel Pals",
    type: "Discord Server",
    members: "2,341 members",
    color: "bg-blue-500",
    initial: "P",
  },
  {
    name: "Crypto Traders",
    type: "Discord Server",
    members: "8,102 members",
    color: "bg-green-500",
    initial: "C",
  },
  {
    name: "Design Club",
    type: "Discord Server",
    members: "1,058 members",
    color: "bg-pink-500",
    initial: "D",
  },
  {
    name: "GamersUnite",
    type: "Discord Server",
    members: "14,200 members",
    color: "bg-orange-500",
    initial: "G",
  },
  {
    name: "my-community.app",
    type: "Web App",
    members: "312 users",
    color: "bg-violet-500",
    initial: "M",
  },
];

export default function ServerSelect() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-indigo-500/8 rounded-full blur-[150px] pointer-events-none translate-x-1/2 translate-y-1/2" />
      {/* Grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <main className="z-10 w-full max-w-xl px-6 flex flex-col gap-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary rounded-2xl shadow-lg shadow-primary/30 mx-auto mb-2">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="13" rx="3" />
              <path d="M8 21l4-5 4 5" />
              <circle cx="8.5" cy="9.5" r="1" fill="white" stroke="none" />
              <circle cx="15.5" cy="9.5" r="1" fill="white" stroke="none" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Choose a server or app</h1>
          <p className="text-muted-foreground text-sm">Select the community you want Nexus to manage.</p>
        </div>

        {/* Server list */}
        <div className="flex flex-col gap-2">
          {SERVERS.map((server, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`flex items-center gap-4 w-full px-4 py-3 rounded-xl border text-left transition-all duration-150 ${
                selected === i
                  ? "border-primary bg-primary/8 shadow-sm shadow-primary/20"
                  : "border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-border"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl ${server.color} flex items-center justify-center flex-shrink-0`}>
                <span className="text-white font-bold text-sm">{server.initial}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{server.name}</div>
                <div className="text-xs text-muted-foreground">{server.type} · {server.members}</div>
              </div>
              {selected === i && (
                <svg className="w-5 h-5 text-primary flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              )}
            </button>
          ))}

          {/* Add new */}
          <button className="flex items-center gap-4 w-full px-4 py-3 rounded-xl border border-dashed border-border/50 text-left hover:border-primary/50 hover:bg-primary/5 transition-all duration-150 group">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
              <svg className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </div>
            <div>
              <div className="font-semibold text-sm text-muted-foreground group-hover:text-foreground transition-colors">Add a new server or app</div>
              <div className="text-xs text-muted-foreground/60">Connect Discord, Slack, or a web community</div>
            </div>
          </button>
        </div>

        {/* Continue */}
        <Button
          variant="default"
          size="lg"
          disabled={selected === null}
          onClick={() => navigate("/dashboard")}
          className="w-full h-12 font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 disabled:opacity-40 transition-all"
        >
          {selected !== null ? `Continue with ${SERVERS[selected].name}` : "Select a server to continue"}
        </Button>

        <button
          onClick={() => navigate("/")}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
        >
          Back to home
        </button>
      </main>
    </div>
  );
}
