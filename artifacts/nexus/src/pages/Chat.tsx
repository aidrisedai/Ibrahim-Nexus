import React, { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Hash, Plus, Send, Trash2, X } from "lucide-react";

type Room = { id: string; name: string; owner_id: string | null; created_at: string };
type Message = { id: string; room_id: string; user_id: string | null; user_email: string; content: string; created_at: string };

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
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Chat() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [me, setMe] = useState<{ id: string; email: string } | null>(null);
  const [wsReady, setWsReady] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Fetch current user
  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (d.id) setMe(d); })
      .catch(() => {});
  }, []);

  // Fetch rooms
  async function loadRooms() {
    const r = await fetch(`${API}/chat/rooms`, { credentials: "include" });
    const data: Room[] = await r.json();
    setRooms(data);
    if (data.length > 0 && !activeRoom) setActiveRoom(data[0]);
  }
  useEffect(() => { loadRooms(); }, []);

  // WebSocket lifecycle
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
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, { id: msg.id, room_id: msg.roomId, user_id: msg.userId, user_email: msg.userEmail, content: msg.content, created_at: msg.createdAt }];
          });
        }
      } catch {}
    };

    ws.onclose = () => {
      setWsReady(false);
      setTimeout(connectWs, 2000);
    };

    ws.onerror = () => ws.close();
  }, [activeRoom]);

  useEffect(() => {
    connectWs();
    return () => { wsRef.current?.close(); };
  }, []);

  // Join room over WS + load messages when room changes
  useEffect(() => {
    if (!activeRoom) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "join", roomId: activeRoom.id }));
    }
    setMessages([]);
    fetch(`${API}/chat/rooms/${activeRoom.id}/messages`, { credentials: "include" })
      .then((r) => r.json())
      .then((data: Message[]) => setMessages(data))
      .catch(() => {});
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [activeRoom?.id]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendMessage() {
    const content = input.trim();
    if (!content || !activeRoom || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({
      type: "message",
      roomId: activeRoom.id,
      userId: me?.id ?? null,
      userEmail: me?.email ?? "Guest",
      content,
    }));
    setInput("");
  }

  async function createRoom() {
    if (!newRoomName.trim()) return;
    const r = await fetch(`${API}/chat/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: newRoomName.trim() }),
    });
    const room: Room = await r.json();
    setRooms((prev) => [...prev, room]);
    setActiveRoom(room);
    setNewRoomName("");
    setShowNewRoom(false);
  }

  async function deleteRoom(room: Room) {
    if (!confirm(`Delete #${room.name}? This cannot be undone.`)) return;
    await fetch(`${API}/chat/rooms/${room.id}`, { method: "DELETE", credentials: "include" });
    setRooms((prev) => prev.filter((r) => r.id !== room.id));
    if (activeRoom?.id === room.id) setActiveRoom(rooms.find((r) => r.id !== room.id) ?? null);
  }

  const myEmail = me?.email ?? "Guest";

  return (
    <div className="flex h-full -m-8 overflow-hidden rounded-xl border border-border bg-background">

      {/* Room sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col border-r border-border bg-secondary/20">
        <div className="px-4 py-4 border-b border-border/50 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Rooms</span>
          <button
            onClick={() => setShowNewRoom((v) => !v)}
            className="w-6 h-6 rounded-md bg-secondary hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors"
            title="New room"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* New room input */}
        {showNewRoom && (
          <div className="px-3 py-2 border-b border-border/40 flex gap-1.5">
            <input
              autoFocus
              type="text"
              placeholder="room-name"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") createRoom(); if (e.key === "Escape") setShowNewRoom(false); }}
              className="flex-1 text-xs px-2 py-1.5 rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary/40"
            />
            <button onClick={createRoom} className="px-2 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity">
              Add
            </button>
            <button onClick={() => setShowNewRoom(false)} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Room list */}
        <div className="flex-1 overflow-y-auto py-2">
          {rooms.length === 0 && (
            <p className="text-xs text-muted-foreground/60 px-4 py-3">No rooms yet. Create one above.</p>
          )}
          {rooms.map((room) => (
            <div
              key={room.id}
              className={`group flex items-center gap-2 px-3 py-2 mx-1 rounded-lg cursor-pointer transition-colors ${
                activeRoom?.id === room.id
                  ? "bg-primary/10 text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              }`}
              onClick={() => setActiveRoom(room)}
            >
              <Hash className="w-3.5 h-3.5 flex-shrink-0 opacity-60" />
              <span className="flex-1 text-sm font-medium truncate">{room.name}</span>
              <button
                onClick={(e) => { e.stopPropagation(); deleteRoom(room); }}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-500 transition-all"
                title="Delete room"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {/* WS status */}
        <div className="px-4 py-3 border-t border-border/40 flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${wsReady ? "bg-emerald-500" : "bg-amber-400 animate-pulse"}`} />
          <span className="text-xs text-muted-foreground">{wsReady ? "Live" : "Connecting…"}</span>
        </div>
      </aside>

      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activeRoom ? (
          <>
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-border/50 flex items-center gap-2 bg-background/80 backdrop-blur-sm flex-shrink-0">
              <Hash className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold text-sm">{activeRoom.name}</span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-1">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                    <Hash className="w-6 h-6 text-muted-foreground/60" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Welcome to #{activeRoom.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">This is the very beginning of the conversation.</p>
                  </div>
                </div>
              )}

              {messages.map((msg, i) => {
                const isMe = msg.user_id === me?.id || msg.user_email === myEmail;
                const prevMsg = messages[i - 1];
                const grouped = prevMsg && prevMsg.user_email === msg.user_email &&
                  new Date(msg.created_at).getTime() - new Date(prevMsg.created_at).getTime() < 60000;

                return (
                  <div key={msg.id} className={`flex gap-3 ${isMe ? "flex-row-reverse" : ""} ${grouped ? "mt-0.5" : "mt-3"}`}>
                    {!grouped ? (
                      <div className={`w-8 h-8 rounded-full ${colorFor(msg.user_email)} flex items-center justify-center flex-shrink-0 text-white text-xs font-bold`}>
                        {initials(msg.user_email)}
                      </div>
                    ) : (
                      <div className="w-8 flex-shrink-0" />
                    )}
                    <div className={`flex flex-col gap-0.5 max-w-[70%] ${isMe ? "items-end" : ""}`}>
                      {!grouped && (
                        <div className={`flex items-baseline gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                          <span className="text-xs font-semibold">{msg.user_email.split("@")[0]}</span>
                          <span className="text-[10px] text-muted-foreground">{formatTime(msg.created_at)}</span>
                        </div>
                      )}
                      <div className={`px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                        isMe
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-secondary text-foreground rounded-tl-sm"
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
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder={`Message #${activeRoom.name}`}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim() || !wsReady}
                  className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-all"
                >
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
