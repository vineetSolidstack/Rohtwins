"use client";

import { useEffect, useRef, useState } from "react";
import { targets } from "@/lib/nutrition";
import { useChat, useExercises, useLogs, useProfile, useReady } from "@/lib/store";
import { bestSet } from "@/lib/training";
import type { ChatMessage } from "@/lib/types";

const STARTERS = [
  "I'm stuck on my bench press. What should I change?",
  "How much protein do I need, and how do I hit it?",
  "I can only train 3 days a week. Is that enough?",
];

export default function CoachPage() {
  const ready = useReady();
  const [chat, setChat] = useChat();
  const [profile] = useProfile();
  const [logs] = useLogs();
  const [exercises] = useExercises();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [chat, streaming]);

  if (!ready) return null;

  const buildContext = () => {
    const lines: string[] = [];
    if (profile) {
      const t = targets(profile);
      lines.push(
        `${profile.sex}, ${profile.age} years, ${profile.heightCm} cm, ${profile.weightKg} kg. Goal: ${profile.goal}. Diet: ${profile.diet}. Daily target: ${t.kcal} kcal, ${t.protein} g protein.`,
      );
    }
    const recent = logs.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    for (const log of recent) {
      const parts = log.entries
        .map((en) => {
          const done = en.sets.filter((s) => s.done);
          if (done.length === 0) return null;
          const b = bestSet(done);
          const name = exercises.find((x) => x.id === en.exerciseId)?.name ?? "exercise";
          return `${name} ${b.weight} kg x ${b.reps}`;
        })
        .filter(Boolean);
      lines.push(`${log.date.slice(0, 10)} ${log.dayName}: ${parts.join(", ")}`);
    }
    return lines.join("\n");
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const next: ChatMessage[] = [...chat, { role: "user", content }];
    setChat(next);
    setInput("");
    setError("");
    setBusy(true);
    setStreaming("");
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-20), context: buildContext() }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "The coach could not answer. Try again.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setStreaming(reply);
      }
      if (reply.trim()) setChat([...next, { role: "assistant", content: reply.trim() }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The coach could not answer. Try again.");
    } finally {
      setStreaming("");
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Coach</h1>
          <p className="text-sm text-muted">An AI coach that knows your plan and recent workouts.</p>
        </div>
        {chat.length > 0 && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => window.confirm("Clear this conversation?") && setChat([])}
          >
            Clear
          </button>
        )}
      </div>

      {chat.length === 0 && !busy && (
        <div className="space-y-2">
          {STARTERS.map((s) => (
            <button key={s} className="card block w-full text-left text-sm hover:border-[#4a4b4f]" onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3" aria-live="polite">
        {chat.map((m, i) => (
          <Bubble key={i} role={m.role} text={m.content} />
        ))}
        {busy && <Bubble role="assistant" text={streaming || "Thinking…"} />}
        {error && <p className="text-sm text-danger">{error}</p>}
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-16 flex gap-2 rounded-2xl border border-line bg-surface p-2 sm:bottom-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          className="input border-0"
          placeholder="Ask your coach"
          aria-label="Message"
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
      <p className="text-xs text-muted">The coach gives general fitness guidance, not medical advice.</p>
    </div>
  );
}

function Bubble({ role, text }: { role: ChatMessage["role"]; text: string }) {
  const mine = role === "user";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          mine ? "bg-accent text-accent-ink" : "border border-line bg-surface"
        }`}
      >
        {text}
      </div>
    </div>
  );
}
