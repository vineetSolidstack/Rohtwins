"use client";

import { useCallback, useSyncExternalStore } from "react";
import { SEED_EXERCISES, SEED_PROGRAMS } from "./seed";
import type {
  BodyEntry,
  ChatMessage,
  Exercise,
  MealPlan,
  Profile,
  Program,
  WorkoutLog,
} from "./types";

// Everything is stored in the browser for now. This file is the single place
// to swap in a real backend (accounts, shared content) later.

const PREFIX = "rohtwins:";
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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
  cache.set(key, value);
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: keep the in-memory value for this visit.
  }
  listeners.forEach((l) => l());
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
const EMPTY_CHAT: ChatMessage[] = [];

export const useExercises = () => useStored<Exercise[]>("exercises", SEED_EXERCISES);
export const usePrograms = () => useStored<Program[]>("programs", SEED_PROGRAMS);
export const useActiveProgramId = () => useStored<string | null>("activeProgram", null);
export const useLogs = () => useStored<WorkoutLog[]>("logs", EMPTY_LOGS);
export const useDraft = () => useStored<WorkoutLog | null>("draft", null);
export const useBody = () => useStored<BodyEntry[]>("body", EMPTY_BODY);
export const useProfile = () => useStored<Profile | null>("profile", null);
export const useMealPlan = () => useStored<MealPlan | null>("mealPlan", null);
export const useChat = () => useStored<ChatMessage[]>("chat", EMPTY_CHAT);

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
