"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/store";

interface Message {
  id: number;
  name: string;
  body: string;
  at: string;
  mine: boolean;
  owner: boolean;
  authorId?: string;
  muted?: boolean;
}

const POLL_MS = 4000;

const time = (iso: string) => {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return d.toLocaleString(undefined, sameDay
    ? { hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

export default function ChatPage() {
  const session = useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lastId = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  const enabled = session.mode === "accounts" && Boolean(session.user);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/chat?after=${lastId.current}`, { cache: "no-store" });
      if (!res.ok) return;
      const data: { messages: Message[]; removed: number[] } = await res.json();
      const gone = new Set(data.removed);
      // Stay pinned to the newest message only if the reader is already at the bottom.
      stick.current =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
      setMessages((prev) => {
        const known = new Set(prev.map((m) => m.id));
        const fresh = data.messages.filter((m) => !known.has(m.id));
        if (fresh.length === 0 && !prev.some((m) => gone.has(m.id))) return prev;
        return [...prev, ...fresh].filter((m) => !gone.has(m.id));
      });
      if (data.messages.length > 0) lastId.current = data.messages[data.messages.length - 1].id;
      setLoaded(true);
    } catch {
      // Offline: try again on the next tick.
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void poll();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void poll();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [enabled, poll]);

  useEffect(() => {
    if (stick.current) endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  if (!enabled) {
    return (
      <div className="card">
        <h1 className="text-xl font-bold">Community chat</h1>
        <p className="mt-1 text-sm text-muted">Chat is available once accounts are set up.</p>
      </div>
    );
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = input.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Message not sent. Try again.");
      setInput("");
      stick.current = true;
      await poll();
      endRef.current?.scrollIntoView({ block: "end" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Message not sent. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (m: Message) => {
    if (!window.confirm("Remove this message for everyone?")) return;
    const res = await fetch(`/api/chat/${m.id}`, { method: "DELETE" });
    if (res.ok) setMessages((prev) => prev.filter((x) => x.id !== m.id));
    else setError("Could not remove the message. Try again.");
  };

  const mute = async (m: Message) => {
    const muted = !m.muted;
    if (muted && !window.confirm(`Stop ${m.name} from posting in chat?`)) return;
    const res = await fetch("/api/chat/mute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: m.authorId, muted }),
    });
    if (res.ok) setMessages((prev) => prev.map((x) => (x.authorId === m.authorId ? { ...x, muted } : x)));
    else setError("Could not update that member. Try again.");
  };

  const isOwner = Boolean(session.user?.isAdmin);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Community chat</h1>
        <p className="text-sm text-muted">Everyone in Rohtwins can read this. Be respectful.</p>
      </div>

      <div className="space-y-3">
        {loaded && messages.length === 0 && (
          <p className="py-8 text-center text-sm text-muted">No messages yet. Say hello.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[85%]">
              <p className={`mb-1 flex items-center gap-2 text-xs text-muted ${m.mine ? "justify-end" : ""}`}>
                <span className="font-medium text-text">{m.mine ? "You" : m.name}</span>
                {m.owner && <span className="chip py-0">Owner</span>}
                {m.muted && <span className="chip py-0">Muted</span>}
                <span>{time(m.at)}</span>
              </p>
              <div
                className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.mine ? "bg-accent text-accent-ink" : "border border-line bg-surface"
                }`}
              >
                {m.body}
              </div>
              {(m.mine || isOwner) && (
                <p className={`mt-1 flex gap-3 text-xs ${m.mine ? "justify-end" : ""}`}>
                  <button className="text-muted hover:text-text" onClick={() => void remove(m)}>
                    Remove
                  </button>
                  {isOwner && !m.mine && !m.owner && (
                    <button className="text-muted hover:text-text" onClick={() => void mute(m)}>
                      {m.muted ? "Unmute member" : "Mute member"}
                    </button>
                  )}
                </p>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} className="h-px scroll-mb-40" />
      </div>

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <form
        className="sticky bottom-16 flex gap-2 rounded-2xl border border-line bg-surface p-2 sm:bottom-4"
        onSubmit={send}
      >
        <input
          className="input border-0"
          placeholder="Write a message"
          aria-label="Message"
          maxLength={500}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
