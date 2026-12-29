"use client";

import { useCallback, useSyncExternalStore } from "react";
import { CONTENT_KEYS, USER_KEYS } from "./keys";
import { SEED_EXERCISES, SEED_PROGRAMS } from "./seed";
import type { BodyEntry, Exercise, MealPlan, Profile, Program, WorkoutLog } from "./types";

// Data lives in the browser first (so logging works with bad gym signal) and,
// when accounts are on, is synced to the signed-in user's account.

const PREFIX = "rohtwins:";
const OWNER_KEY = PREFIX + "owner";
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// ---------- Session ----------

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

export interface Session {
  /** "local": no database configured, everything stays on this device. */
  mode: "loading" | "local" | "accounts";
  user: User | null;
  /** True while some changes have not reached the server yet. */
  unsynced: boolean;
  /** True when this user can upload video files. */
  uploads: boolean;
  /** True when password reset by email is available. */
  reset: boolean;
}

let session: Session = { mode: "loading", user: null, unsynced: false, uploads: false, reset: false };
const LOADING: Session = session;

const setSession = (patch: Partial<Session>) => {
  session = { ...session, ...patch };
  notify();
};

export const useSession = () =>
  useSyncExternalStore(
    subscribe,
    () => session,
    () => LOADING,
  );

/** The app owner can edit shared content. Without accounts, anyone on the device can. */
export const canManage = (s: Session) => s.mode === "local" || Boolean(s.user?.isAdmin);

const isUserKey = (key: string) => (USER_KEYS as readonly string[]).includes(key);
const isContentKey = (key: string) => (CONTENT_KEYS as readonly string[]).includes(key);

function clearLocal(keys: readonly string[]) {
  for (const key of keys) {
    cache.delete(key);
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  }
}

function storeLocal(key: string, value: unknown) {
  cache.set(key, value);
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: keep the in-memory value for this visit.
  }
}

/** Loads the session, shared content and the user's data. Call on start and after sign-in. */
export async function loadSession() {
  let me: {
    mode: "local" | "accounts";
    user?: User | null;
    uploads?: boolean;
    reset?: boolean;
    data?: Record<string, unknown>;
    content?: Record<string, unknown>;
  };
  try {
    const res = await fetch("/api/me", { cache: "no-store" });
    if (!res.ok) throw new Error();
    me = await res.json();
  } catch {
    // Server unreachable: keep working from this device.
    if (session.mode === "loading") setSession({ mode: "local", user: null });
    return;
  }

  if (me.mode === "local" || !me.user) {
    setSession({ mode: me.mode, user: null, reset: Boolean(me.reset) });
    return;
  }

  // Never mix one member's cached data into another member's account.
  let owner: string | null = null;
  try {
    owner = window.localStorage.getItem(OWNER_KEY);
  } catch {
    // ignore
  }
  if (owner && owner !== me.user.id) clearLocal(USER_KEYS);

  session = { ...session, mode: "accounts", user: me.user, uploads: Boolean(me.uploads) };

  for (const key of USER_KEYS) {
    if (me.data && key in me.data) {
      storeLocal(key, me.data[key]);
    } else {
      // Data made on this device before signing up moves into the account.
      let raw: string | null = null;
      try {
        raw = window.localStorage.getItem(PREFIX + key);
      } catch {
        // ignore
      }
      if (raw !== null) queue(key);
    }
  }
  for (const key of CONTENT_KEYS) {
    if (me.content && key in me.content) storeLocal(key, me.content[key]);
    else clearLocal([key]); // fall back to the built-in starter content
  }
  try {
    window.localStorage.setItem(OWNER_KEY, me.user.id);
  } catch {
    // ignore
  }
  notify();
}

export async function signOut() {
  await flush();
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    // ignore
  }
  clearLocal(USER_KEYS);
  try {
    window.localStorage.removeItem(OWNER_KEY);
  } catch {
    // ignore
  }
  dirty.clear();
  setSession({ user: null, unsynced: false, uploads: false });
}

// ---------- Sync ----------

const dirty = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

function queue(key: string, delay = 600) {
  dirty.add(key);
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

async function flush() {
  clearTimeout(timer);
  if (session.mode !== "accounts" || !session.user) return;
  let failed = false;
  for (const key of [...dirty]) {
    const body = JSON.stringify({ value: cache.has(key) ? cache.get(key) : readRaw(key) });
    const url = isContentKey(key) ? `/api/content/${key}` : `/api/data/${key}`;
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: body.length < 60_000,
      });
      if (res.status === 401) {
        // Session ended elsewhere: back to the sign-in screen, data stays on the device.
        setSession({ user: null, unsynced: false, uploads: false });
        return;
      }
      if (!res.ok) throw new Error();
      dirty.delete(key);
    } catch {
      failed = true;
    }
  }
  if (session.unsynced !== failed) setSession({ unsynced: failed });
  if (failed) timer = setTimeout(flush, 8000);
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && dirty.size > 0) void flush();
  });
}

// ---------- Stored values ----------

function readRaw(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function read<T>(key: string, fallback: T): T {
  if (!cache.has(key)) {
    let value = fallback;
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (raw !== null) value = JSON.parse(raw) as T;
    } catch {
      // Unreadable storage: fall back to defaults.
    }
    cache.set(key, value);
  }
  return cache.get(key) as T;
}

function write<T>(key: string, value: T) {
  storeLocal(key, value);
  if (session.mode === "accounts" && session.user) {
    if (isUserKey(key) || (isContentKey(key) && session.user.isAdmin)) queue(key);
  }
  notify();
}

type Setter<T> = (next: T | ((prev: T) => T)) => void;

function useStored<T>(key: string, fallback: T): [T, Setter<T>] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback<Setter<T>>(
    (next) => {
      const prev = read(key, fallback);
      write(key, typeof next === "function" ? (next as (p: T) => T)(prev) : next);
    },
    [key, fallback],
  );
  return [value, set];
}

/** False during server render and hydration, true once browser data is readable. */
export function useReady() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

const EMPTY_LOGS: WorkoutLog[] = [];
const EMPTY_BODY: BodyEntry[] = [];

export const useExercises = () => useStored<Exercise[]>("exercises", SEED_EXERCISES);
export const usePrograms = () => useStored<Program[]>("programs", SEED_PROGRAMS);
export const useActiveProgramId = () => useStored<string | null>("activeProgram", null);
export const useLogs = () => useStored<WorkoutLog[]>("logs", EMPTY_LOGS);
export const useDraft = () => useStored<WorkoutLog | null>("draft", null);
export const useBody = () => useStored<BodyEntry[]>("body", EMPTY_BODY);
export const useProfile = () => useStored<Profile | null>("profile", null);
export const useMealPlan = () => useStored<MealPlan | null>("mealPlan", null);

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
