import React, { useEffect, useRef, useState, useCallback } from "react";
import { Hash, Plus, Send, Trash2, X, UserPlus, Check, Users, ChevronDown, ChevronUp } from "lucide-react";

type Room = { id: string; name: string; owner_id: string | null; is_owner: boolean; created_at: string };
type Message = { id: string; room_id: string; user_id: string | null; user_email: string; content: string; created_at: string };
type Friend = { friendship_id: string; id: string; email: string };
type FriendRequest = { friendship_id: string; id: string; email: string; created_at: string };
type Member = { id: string; email: string };

const API = "/api";
const WS_URL = (() => {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/api/ws`;
})();

function initials(email: string) {
  return email.split("@")[0].slice(0, 2).toUpperCase();
}
function colorFor(email: string) {
  const colors = ["bg-blue-500","bg-emerald-500","bg-violet-500","bg-rose-500","bg-amber-500","bg-teal-500","bg-cyan-500","bg-fuchsia-500"];
  let h = 0;
  for (const c of email) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
  return colors[h % colors.length];
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Chat() {
  const [me, setMe] = useState<{ id: string; email: string } | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [input, setInput] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [friendEmail, setFriendEmail] = useState("");
  const [friendMsg, setFriendMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showFriends, setShowFriends] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [wsReady, setWsReady] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Load current user
  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: "include" })
      .then(r => r.json()).then(d => { if (d.id) setMe(d); }).catch(() => {});
  }, []);

  // Load rooms
  async function loadRooms() {
    const r = await fetch(`${API}/chat/rooms`, { credentials: "include" });
    if (!r.ok) return;
    const data: Room[] = await r.json();
    setRooms(data);
    if (data.length > 0 && !activeRoom) setActiveRoom(data[0]);
  }
  useEffect(() => { loadRooms(); }, []);

  // Load friends + requests
  async function loadFriends() {
    const [fr, rq] = await Promise.all([
      fetch(`${API}/friends`, { credentials: "include" }).then(r => r.json()),
      fetch(`${API}/friends/requests`, { credentials: "include" }).then(r => r.json()),
    ]);
    if (Array.isArray(fr)) setFriends(fr);
    if (Array.isArray(rq)) setRequests(rq);
  }
  useEffect(() => { loadFriends(); }, []);

  // WebSocket
  const connectWs = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState < 2) return;
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    ws.onopen = () => {
      setWsReady(true);
      if (activeRoom) ws.send(JSON.stringify({ type: "join", roomId: activeRoom.id }));
    };
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "message") {
          setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, {
            id: msg.id, room_id: msg.roomId, user_id: msg.userId,
            user_email: msg.userEmail, content: msg.content, created_at: msg.createdAt,
          }]);
        }
      } catch {}
    };
    ws.onclose = () => { setWsReady(false); setTimeout(connectWs, 2000); };
    ws.onerror = () => ws.close();
  }, [activeRoom]);

  useEffect(() => { connectWs(); return () => { wsRef.current?.close(); }; }, []);

  // Switch room
  useEffect(() => {
    if (!activeRoom) return;
    if (wsRef.current?.readyState === WebSocket.OPEN)
      wsRef.current.send(JSON.stringify({ type: "join", roomId: activeRoom.id }));
    setMessages([]);
    setShowInvite(false);
    fetch(`${API}/chat/rooms/${activeRoom.id}/messages`, { credentials: "include" })
      .then(r => r.json()).then((d: Message[]) => { if (Array.isArray(d)) setMessages(d); }).catch(() => {});
    fetch(`${API}/chat/rooms/${activeRoom.id}/members`, { credentials: "include" })
      .then(r => r.json()).then((d: Member[]) => { if (Array.isArray(d)) setMembers(d); }).catch(() => {});
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [activeRoom?.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  function sendMessage() {
    const content = input.trim();
    if (!content || !activeRoom || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current!.send(JSON.stringify({
      type: "message", roomId: activeRoom.id,
      userId: me?.id ?? null, userEmail: me?.email ?? "Guest", content,
    }));
    setInput("");
  }

  async function createRoom() {
    if (!newRoomName.trim()) return;
    const r = await fetch(`${API}/chat/rooms`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "include", body: JSON.stringify({ name: newRoomName.trim() }),
    });
    if (!r.ok) return;
    const room: Room = await r.json();
    setRooms(prev => [...prev, room]);
    setActiveRoom(room);
    setNewRoomName(""); setShowNewRoom(false);
  }

  async function deleteRoom(room: Room) {
    if (!confirm(`Delete #${room.name}?`)) return;
    const r = await fetch(`${API}/chat/rooms/${room.id}`, { method: "DELETE", credentials: "include" });
    if (!r.ok) return;
    setRooms(prev => prev.filter(x => x.id !== room.id));
    if (activeRoom?.id === room.id) setActiveRoom(rooms.find(x => x.id !== room.id) ?? null);
  }

  async function sendFriendRequest() {
    setFriendMsg(null);
    const r = await fetch(`${API}/friends/request`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "include", body: JSON.stringify({ email: friendEmail }),
    });
    const d = await r.json();
    setFriendMsg(r.ok ? { ok: true, text: `Friend request sent to ${d.email}.` } : { ok: false, text: d.error });
    if (r.ok) setFriendEmail("");
  }

  async function acceptRequest(id: string) {
    await fetch(`${API}/friends/${id}/accept`, { method: "POST", credentials: "include" });
    loadFriends();
  }
  async function declineRequest(id: string) {
    await fetch(`${API}/friends/${id}/decline`, { method: "POST", credentials: "include" });
    loadFriends();
  }
  async function removeFriend(id: string) {
    await fetch(`${API}/friends/${id}/decline`, { method: "POST", credentials: "include" });
    loadFriends();
  }

  async function inviteFriend(friendId: string) {
    if (!activeRoom) return;
    const r = await fetch(`${API}/chat/rooms/${activeRoom.id}/invite`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "include", body: JSON.stringify({ friendId }),
    });
    if (r.ok) {
      // Refresh members
      fetch(`${API}/chat/rooms/${activeRoom.id}/members`, { credentials: "include" })
        .then(res => res.json()).then((d: Member[]) => { if (Array.isArray(d)) setMembers(d); });
    }
  }

  const memberIds = new Set(members.map(m => m.id));
  const uninvitedFriends = friends.filter(f => !memberIds.has(f.id));
  const myEmail = me?.email ?? "Guest";

  return (
    <div className="flex h-full -m-8 overflow-hidden rounded-xl border border-border bg-background">

      {/* Left sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col border-r border-border bg-secondary/20 overflow-y-auto">

        {/* Rooms section */}
        <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between flex-shrink-0">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Rooms</span>
          <button onClick={() => setShowNewRoom(v => !v)}
            className="w-6 h-6 rounded-md bg-secondary hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors" title="New room">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {showNewRoom && (
          <div className="px-3 py-2 border-b border-border/40 flex gap-1.5">
            <input autoFocus type="text" placeholder="room-name" value={newRoomName}
              onChange={e => setNewRoomName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") createRoom(); if (e.key === "Escape") setShowNewRoom(false); }}
              className="flex-1 text-xs px-2 py-1.5 rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary/40" />
            <button onClick={createRoom} className="px-2 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:opacity-90">Add</button>
            <button onClick={() => setShowNewRoom(false)} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        <div className="py-1">
          {rooms.length === 0 && <p className="text-xs text-muted-foreground/60 px-4 py-3">No rooms yet.</p>}
          {rooms.map(room => (
            <div key={room.id}
              className={`group flex items-center gap-2 px-3 py-2 mx-1 rounded-lg cursor-pointer transition-colors ${
                activeRoom?.id === room.id ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              }`}
              onClick={() => setActiveRoom(room)}>
              <Hash className="w-3.5 h-3.5 flex-shrink-0 opacity-60" />
              <span className="flex-1 text-sm font-medium truncate">{room.name}</span>
              {room.is_owner && (
                <button onClick={e => { e.stopPropagation(); deleteRoom(room); }}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-500 transition-all" title="Delete">
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Friends section */}
        <div className="border-t border-border/50 flex-shrink-0">
          <button onClick={() => setShowFriends(v => !v)}
            className="w-full px-4 py-3 flex items-center justify-between hover:bg-secondary/40 transition-colors">
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Friends
              {requests.length > 0 && (
                <span className="ml-1 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  {requests.length}
                </span>
              )}
            </span>
            {showFriends ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
          </button>

          {showFriends && (
            <div className="px-3 pb-3 flex flex-col gap-2">
              {/* Add friend input */}
              <div className="flex gap-1.5">
                <input type="email" placeholder="Add by email…" value={friendEmail}
                  onChange={e => setFriendEmail(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") sendFriendRequest(); }}
                  className="flex-1 text-xs px-2 py-1.5 rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary/40" />
                <button onClick={sendFriendRequest} disabled={!friendEmail.trim()}
                  className="p-1.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-40 transition-all" title="Send request">
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
              </div>
              {friendMsg && (
                <p className={`text-[11px] px-2 py-1.5 rounded-md ${friendMsg.ok ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400" : "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"}`}>
                  {friendMsg.text}
                </p>
              )}

              {/* Pending requests */}
              {requests.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold mt-1">Requests</p>
                  {requests.map(req => (
                    <div key={req.friendship_id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-primary/5 border border-primary/20">
                      <div className={`w-6 h-6 rounded-full ${colorFor(req.email)} flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0`}>
                        {initials(req.email)}
                      </div>
                      <span className="flex-1 text-xs truncate text-foreground">{req.email.split("@")[0]}</span>
                      <button onClick={() => acceptRequest(req.friendship_id)} title="Accept"
                        className="w-5 h-5 rounded-md bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 transition-colors">
                        <Check className="w-3 h-3" />
                      </button>
                      <button onClick={() => declineRequest(req.friendship_id)} title="Decline"
                        className="w-5 h-5 rounded-md bg-secondary text-muted-foreground flex items-center justify-center hover:text-red-500 transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Friends list */}
              {friends.length === 0 && requests.length === 0 && (
                <p className="text-xs text-muted-foreground/50 px-1">No friends yet. Add one above.</p>
              )}
              {friends.map(f => (
                <div key={f.friendship_id} className="group flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-secondary/50 transition-colors">
                  <div className={`w-6 h-6 rounded-full ${colorFor(f.email)} flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0`}>
                    {initials(f.email)}
                  </div>
                  <span className="flex-1 text-xs text-foreground truncate">{f.email.split("@")[0]}</span>
                  <button onClick={() => removeFriend(f.friendship_id)} title="Remove friend"
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-500 transition-all">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* WS status */}
        <div className="mt-auto px-4 py-3 border-t border-border/40 flex items-center gap-2 flex-shrink-0">
          <div className={`w-2 h-2 rounded-full ${wsReady ? "bg-emerald-500" : "bg-amber-400 animate-pulse"}`} />
          <span className="text-xs text-muted-foreground">{wsReady ? "Live" : "Connecting…"}</span>
        </div>
      </aside>

      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activeRoom ? (
          <>
            {/* Header */}
            <div className="px-5 py-3 border-b border-border/50 flex items-center gap-3 bg-background/80 backdrop-blur-sm flex-shrink-0">
              <Hash className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="font-semibold text-sm flex-1">{activeRoom.name}</span>

              {/* Member avatars */}
              <div className="flex items-center gap-1">
                {members.slice(0, 5).map(m => (
                  <div key={m.id} title={m.email}
                    className={`w-6 h-6 rounded-full ${colorFor(m.email)} flex items-center justify-center text-white text-[9px] font-bold border-2 border-background -ml-1 first:ml-0`}>
                    {initials(m.email)}
                  </div>
                ))}
                {members.length > 5 && <span className="text-xs text-muted-foreground ml-1">+{members.length - 5}</span>}
              </div>

              {/* Invite button — only owner, only if has uninvited friends */}
              {activeRoom.is_owner && friends.length > 0 && (
                <button onClick={() => setShowInvite(v => !v)}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${
                    showInvite ? "bg-primary/10 border-primary/30 text-primary" : "border-border text-muted-foreground hover:text-foreground hover:border-border/80"
                  }`}>
                  <UserPlus className="w-3.5 h-3.5" />
                  Invite
                </button>
              )}
            </div>

            {/* Invite dropdown */}
            {showInvite && activeRoom.is_owner && (
              <div className="px-5 py-3 border-b border-border/40 bg-secondary/10 flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-muted-foreground">Invite a friend:</span>
                {uninvitedFriends.length === 0 ? (
                  <span className="text-xs text-muted-foreground/60">All friends are already in this room.</span>
                ) : (
                  uninvitedFriends.map(f => (
                    <button key={f.id} onClick={() => inviteFriend(f.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-background hover:bg-primary/5 hover:border-primary/30 transition-colors text-xs font-medium">
                      <div className={`w-4 h-4 rounded-full ${colorFor(f.email)} flex items-center justify-center text-white text-[8px] font-bold`}>
                        {initials(f.email)}
                      </div>
                      {f.email.split("@")[0]}
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-1">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                    <Hash className="w-6 h-6 text-muted-foreground/60" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Welcome to #{activeRoom.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Start the conversation.</p>
                  </div>
                </div>
              )}
              {messages.map((msg, i) => {
                const isMe = msg.user_id === me?.id || msg.user_email === myEmail;
                const prev = messages[i - 1];
                const grouped = prev && prev.user_email === msg.user_email &&
                  new Date(msg.created_at).getTime() - new Date(prev.created_at).getTime() < 60000;

                return (
                  <div key={msg.id} className={`flex gap-3 ${isMe ? "flex-row-reverse" : ""} ${grouped ? "mt-0.5" : "mt-3"}`}>
                    {!grouped ? (
                      <div className={`w-8 h-8 rounded-full ${colorFor(msg.user_email)} flex items-center justify-center flex-shrink-0 text-white text-xs font-bold`}>
                        {initials(msg.user_email)}
                      </div>
                    ) : <div className="w-8 flex-shrink-0" />}
                    <div className={`flex flex-col gap-0.5 max-w-[70%] ${isMe ? "items-end" : ""}`}>
                      {!grouped && (
                        <div className={`flex items-baseline gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                          <span className="text-xs font-semibold">{msg.user_email.split("@")[0]}</span>
                          <span className="text-[10px] text-muted-foreground">{formatTime(msg.created_at)}</span>
                        </div>
                      )}
                      <div className={`px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                        isMe ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-secondary text-foreground rounded-tl-sm"
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="px-4 py-3 border-t border-border/50 bg-background/80 backdrop-blur-sm flex-shrink-0">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-secondary/30 focus-within:border-primary/40 focus-within:bg-background transition-colors">
                <input ref={inputRef} type="text" value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder={`Message #${activeRoom.name}`}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/50" />
                <button onClick={sendMessage} disabled={!input.trim() || !wsReady}
                  className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-all">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground/50 mt-1.5 px-1">
                Chatting as <strong>{myEmail}</strong>
              </p>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-8">
            <Hash className="w-10 h-10 text-muted-foreground/30" />
            <p className="font-semibold text-muted-foreground">No room selected</p>
            <p className="text-xs text-muted-foreground/60">Create a room in the sidebar to start chatting.</p>
          </div>
        )}
      </div>
    </div>
  );
}
