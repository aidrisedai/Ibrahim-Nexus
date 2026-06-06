import React, { useState } from "react";
import { Users, Mail, Copy, Trash2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

type Role = "Owner" | "Admin" | "Member";

interface Member {
  id: number;
  name: string;
  email: string;
  role: Role;
  joined: string;
  avatar: string;
}

const ROLE_STYLES: Record<Role, string> = {
  Owner: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  Admin: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Member: "bg-secondary text-muted-foreground",
};

const INITIAL_MEMBERS: Member[] = [
  { id: 1, name: "You", email: "you@example.com", role: "Owner", joined: "Jun 1, 2026", avatar: "Y" },
];

interface PendingInvite {
  id: number;
  email: string;
  role: Role;
  link: string;
}

export default function Team() {
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("Member");
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  function sendInvite() {
    if (!inviteEmail.trim()) return;
    const newInvite: PendingInvite = {
      id: Date.now(),
      email: inviteEmail.trim(),
      role: inviteRole,
      link: `https://nexus.app/invite/${Math.random().toString(36).slice(2, 10)}`,
    };
    setInvites((prev) => [...prev, newInvite]);
    setInviteEmail("");
    setInviteRole("Member");
    setShowDialog(false);
  }

  function revokeInvite(id: number) {
    setInvites((prev) => prev.filter((i) => i.id !== id));
  }

  function copyLink(invite: PendingInvite) {
    navigator.clipboard.writeText(invite.link).catch(() => {});
    setCopied(invite.id);
    setTimeout(() => setCopied(null), 1500);
  }

  function changeRole(memberId: number, role: Role) {
    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
    setOpenDropdown(null);
  }

  function removeMember(memberId: number) {
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    setOpenDropdown(null);
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500" onClick={() => setOpenDropdown(null)}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Team</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage who can co-administer this server.</p>
        </div>
        <Button onClick={(e) => { e.stopPropagation(); setShowDialog(true); }} className="gap-2">
          <Users className="w-4 h-4" />
          Invite Member
        </Button>
      </div>

      {/* Members table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-border bg-muted/30">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Members — {members.length}
          </span>
        </div>
        <div className="divide-y divide-border">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-4 px-5 py-4">
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <span className="text-white text-sm font-bold">{member.avatar}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{member.name}</p>
                <p className="text-xs text-muted-foreground">{member.email}</p>
              </div>
              <span className="text-xs text-muted-foreground hidden sm:block">{member.joined}</span>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${ROLE_STYLES[member.role]}`}>
                {member.role}
              </span>
              {member.role !== "Owner" && (
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setOpenDropdown(openDropdown === member.id ? null : member.id)}
                    className="p-1.5 rounded-lg hover:bg-secondary transition-colors text-muted-foreground"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {openDropdown === member.id && (
                    <div className="absolute right-0 top-full mt-1 w-40 bg-popover border border-border rounded-xl shadow-lg z-10 overflow-hidden">
                      {(["Admin", "Member"] as Role[]).filter((r) => r !== member.role).map((r) => (
                        <button
                          key={r}
                          onClick={() => changeRole(member.id, r)}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-secondary transition-colors"
                        >
                          Make {r}
                        </button>
                      ))}
                      <button
                        onClick={() => removeMember(member.id)}
                        className="w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Pending invites */}
      {invites.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-3 border-b border-border bg-muted/30">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Pending Invites — {invites.length}
            </span>
          </div>
          <div className="divide-y divide-border">
            {invites.map((invite) => (
              <div key={invite.id} className="flex items-center gap-4 px-5 py-4">
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{invite.email}</p>
                  <p className="text-xs text-muted-foreground">Invite pending</p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${ROLE_STYLES[invite.role]}`}>
                  {invite.role}
                </span>
                <button
                  onClick={() => copyLink(invite)}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5 rounded-lg hover:bg-secondary"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied === invite.id ? "Copied!" : "Copy Link"}
                </button>
                <button
                  onClick={() => revokeInvite(invite.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-muted-foreground hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {invites.length === 0 && members.length <= 1 && (
        <div className="bg-card border border-border rounded-xl py-14 flex flex-col items-center text-center gap-3 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
            <Users className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium">It's just you right now</p>
          <p className="text-xs text-muted-foreground/70 max-w-xs">
            Invite teammates to help manage this server together.
          </p>
          <Button variant="outline" size="sm" className="mt-1" onClick={() => setShowDialog(true)}>
            Invite someone
          </Button>
        </div>
      )}

      {/* Invite dialog */}
      {showDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowDialog(false)}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="text-lg font-bold">Invite a team member</h2>
              <p className="text-sm text-muted-foreground mt-0.5">They'll get access to manage this server.</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="colleague@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendInvite()}
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as Role)}
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                >
                  <option value="Admin">Admin — can manage bot settings</option>
                  <option value="Member">Member — read-only access</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={sendInvite} disabled={!inviteEmail.trim()}>
                Send Invite
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
