import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Copy, Check } from "lucide-react";

const DISCORD_REDIRECT_URI = `${window.location.origin}/api/auth/discord/callback`;

const PLATFORMS = [
  {
    name: "Discord",
    type: "Community platform",
    tagline: "Servers, voice, text & bots",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
      </svg>
    ),
    bg: "bg-[#5865F2]",
    text: "text-white",
    supported: true,
  },
  {
    name: "WhatsApp",
    type: "Messaging platform",
    tagline: "Groups, broadcasts & automation",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
      </svg>
    ),
    bg: "bg-[#25D366]",
    text: "text-white",
    supported: false,
  },
  {
    name: "Telegram",
    type: "Messaging platform",
    tagline: "Channels, groups & bots",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    ),
    bg: "bg-[#26A5E4]",
    text: "text-white",
    supported: false,
  },
  {
    name: "Slack",
    type: "Workspace platform",
    tagline: "Channels, workflows & apps",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" />
      </svg>
    ),
    bg: "bg-[#4A154B]",
    text: "text-white",
    supported: false,
  },
  {
    name: "Reddit",
    type: "Community platform",
    tagline: "Subreddits, moderation & bots",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
      </svg>
    ),
    bg: "bg-[#FF4500]",
    text: "text-white",
    supported: false,
  },
  {
    name: "Twitch",
    type: "Streaming platform",
    tagline: "Chat, commands & moderation",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" />
      </svg>
    ),
    bg: "bg-[#9146FF]",
    text: "text-white",
    supported: false,
  },
];

export default function ServerSelect() {
  const navigate = useNavigate();
  const [openPlatform, setOpenPlatform] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function handlePlatformClick(platformName: string) {
    setOpenPlatform((prev) => (prev === platformName ? null : platformName));
  }

  function handleConnectDiscord() {
    window.open("/api/auth/discord", "_blank", "noopener");
  }

  function copyRedirectUri() {
    navigator.clipboard.writeText(DISCORD_REDIRECT_URI).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden py-10">
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-indigo-500/8 rounded-full blur-[150px] pointer-events-none translate-x-1/2 translate-y-1/2" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <main className="z-10 w-full max-w-xl px-6 flex flex-col gap-5">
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
          <h1 className="text-2xl font-extrabold tracking-tight">Choose where to deploy Nexus</h1>
          <p className="text-muted-foreground text-sm">Connect a platform below to get started.</p>
        </div>

        {/* No connected servers notice */}
        <div className="flex flex-col items-center gap-2 py-5 px-4 rounded-xl border border-dashed border-border/60 bg-secondary/20 text-center">
          <svg className="w-8 h-8 text-muted-foreground/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="13" rx="3" />
            <path d="M8 21l4-5 4 5" />
          </svg>
          <p className="text-sm font-semibold text-muted-foreground">No servers connected yet</p>
          <p className="text-xs text-muted-foreground/60">Connect a platform below to link your communities.</p>
        </div>

        {/* Platforms */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">Connect a platform</p>
          <div className="flex flex-col gap-2">
            {PLATFORMS.map((platform) => {
              const isOpen = openPlatform === platform.name;
              return (
                <div key={platform.name}>
                  <button
                    onClick={() => handlePlatformClick(platform.name)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all duration-150 w-full ${
                      isOpen
                        ? "border-primary/60 bg-primary/5"
                        : "border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-border"
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg ${platform.bg} ${platform.text} flex items-center justify-center flex-shrink-0`}>
                      {platform.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{platform.name}</span>
                        {platform.supported && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">Available</span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{platform.tagline}</div>
                    </div>
                    <svg
                      className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>

                  {/* Expanded connect panel */}
                  {isOpen && (
                    <div className="mt-1 rounded-xl border border-primary/30 bg-card shadow-lg shadow-primary/10 overflow-hidden animate-in slide-in-from-top-2 duration-200">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-secondary/30">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-lg ${platform.bg} ${platform.text} flex items-center justify-center flex-shrink-0`}>
                            <div className="scale-75">{platform.icon}</div>
                          </div>
                          <span className="text-sm font-semibold">Connect {platform.name}</span>
                        </div>
                        <button
                          onClick={() => setOpenPlatform(null)}
                          className="w-6 h-6 rounded-md hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6L6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>

                      <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
                        <div className={`w-14 h-14 rounded-2xl ${platform.bg} ${platform.text} flex items-center justify-center shadow-lg`}>
                          <div className="scale-125">{platform.icon}</div>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Sign in with {platform.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Authorize Nexus to access your {platform.name} communities.
                          </p>
                        </div>
                        {platform.supported ? (
                          <div className="flex flex-col items-center gap-3 w-full mt-1">
                            <Button
                              size="sm"
                              className={`gap-2 font-semibold ${platform.bg} ${platform.text} hover:opacity-90 border-0`}
                              onClick={handleConnectDiscord}
                            >
                              Connect {platform.name}
                            </Button>
                            <div className="w-full rounded-lg border border-border/60 bg-secondary/30 p-3 text-left">
                              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                                Step 1 — Add this redirect URI in your{" "}
                                <a
                                  href="https://discord.com/developers/applications"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary underline underline-offset-2"
                                >
                                  Discord app
                                </a>
                              </p>
                              <div className="flex items-center gap-2">
                                <code className="flex-1 text-[10px] text-foreground/80 break-all leading-relaxed">
                                  {DISCORD_REDIRECT_URI}
                                </code>
                                <button
                                  onClick={copyRedirectUri}
                                  className="flex-shrink-0 p-1.5 rounded-md hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
                                  title="Copy redirect URI"
                                >
                                  {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                            <p className="text-[10px] text-muted-foreground/60">
                              Step 2 — Click Connect above to authorize
                            </p>
                          </div>
                        ) : (
                          <div className="mt-1 flex flex-col items-center gap-1">
                            <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground">
                              Coming soon
                            </span>
                            <p className="text-xs text-muted-foreground/60 mt-1">
                              {platform.name} integration is on our roadmap.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer nav */}
        <div className="flex items-center justify-between pt-1">
          <button
            onClick={() => navigate("/")}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back
          </button>
        </div>
      </main>
    </div>
  );
}
