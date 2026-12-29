"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { loadSession, useSession } from "@/lib/store";

/** Shows the app once the visitor is signed in (or when accounts are not configured). */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const path = usePathname();

  useEffect(() => {
    void loadSession();
  }, []);

  if (session.mode === "loading") {
    return <p className="py-16 text-center text-sm text-muted">Loading…</p>;
  }
  if (session.mode === "accounts" && !session.user) {
    // The reset link must open for someone who is signed out.
    return path === "/reset" ? <>{children}</> : <AuthForm canReset={session.reset} />;
  }
  return <>{children}</>;
}

function AuthForm({ canReset }: { canReset: boolean }) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Try again.");
      if (mode === "forgot") setSent(true);
      else await loadSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm pt-6">
      <h1 className="text-2xl font-bold">
        {mode === "login" ? "Sign in" : mode === "register" ? "Create your account" : "Reset your password"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {mode === "forgot"
          ? "Enter your email and we will send you a link to choose a new password."
          : "Follow the programs, track every workout and keep your progress on any device."}
      </p>

      {sent ? (
        <p className="card mt-5 text-sm" role="status">
          If an account exists for {email}, a reset link is on its way. It expires in 1 hour. Check your spam folder
          if you do not see it.
        </p>
      ) : (
      <form className="card mt-5 space-y-3" onSubmit={submit}>
        {mode === "register" && (
          <label className="block">
            <span className="label">Name</span>
            <input className="input" autoComplete="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}
        <label className="block">
          <span className="label">Email</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== "forgot" && (
        <label className="block">
          <span className="label">Password{mode === "register" ? " (at least 8 characters)" : ""}</span>
          <input
            className="input"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={mode === "register" ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        )}
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary w-full" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}
        </button>
      </form>
      )}

      <div className="mt-4 flex flex-col items-center gap-3 text-sm">
        <button
          className="text-accent"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
            setSent(false);
          }}
        >
          {mode === "login" ? "New here? Create an account" : mode === "register" ? "Already have an account? Sign in" : "Back to sign in"}
        </button>
        {mode === "login" && canReset && (
          <button
            className="text-muted hover:text-text"
            onClick={() => {
              setMode("forgot");
              setError("");
            }}
          >
            Forgot your password?
          </button>
        )}
      </div>
    </div>
  );
}
