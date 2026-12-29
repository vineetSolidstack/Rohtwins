import type {
  Exercise,
  LoggedExercise,
  Program,
  ProgramItem,
  WorkoutLog,
} from "./types";

const STEP_KG = 2.5;

/** Past sessions of one exercise, newest first, completed sets only. */
export function history(logs: WorkoutLog[], exerciseId: string) {
  return logs
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((log) => {
      const entry = log.entries.find((x) => x.exerciseId === exerciseId);
      const sets = entry ? entry.sets.filter((s) => s.done) : [];
      return { date: log.date, sets };
    })
    .filter((h) => h.sets.length > 0);
}

/** Epley estimate of a one-rep max. */
export const est1rm = (weight: number, reps: number) =>
  reps <= 1 ? weight : weight * (1 + reps / 30);

export const bestSet = (sets: { weight: number; reps: number }[]) =>
  sets.reduce((best, s) => (est1rm(s.weight, s.reps) > est1rm(best.weight, best.reps) ? s : best));

export interface Suggestion {
  weight: number;
  reps: number;
  note: string;
}

/** What to aim for today, based on the last time this exercise was done. */
export function suggest(logs: WorkoutLog[], item: ProgramItem): Suggestion {
  const past = history(logs, item.exerciseId);
  if (past.length === 0) {
    return {
      weight: 0,
      reps: item.repsMin,
      note: `First time: pick a weight you can lift ${item.repsMin} to ${item.repsMax} times.`,
    };
  }
  const last = past[0].sets;
  const weight = Math.max(...last.map((s) => s.weight));
  const topSets = last.filter((s) => s.weight === weight);
  const minReps = Math.min(...topSets.map((s) => s.reps));

  if (past.length >= 3) {
    const marks = past.slice(0, 3).map((h) => {
      const b = bestSet(h.sets);
      return `${b.weight}x${b.reps}`;
    });
    if (marks.every((m) => m === marks[0]) && minReps < item.repsMax) {
      return {
        weight,
        reps: minReps,
        note: "Same result 3 sessions in a row. Try a swap, or drop the weight 10% and build back up.",
      };
    }
  }

  if (minReps >= item.repsMax) {
    return {
      weight: weight + STEP_KG,
      reps: item.repsMin,
      note: `You hit ${item.repsMax} reps on every set last time. Go up ${STEP_KG} kg.`,
    };
  }
  return {
    weight,
    reps: Math.min(item.repsMax, minReps + 1),
    note: `Last time: ${weight} kg x ${minReps}. Same weight, one more rep.`,
  };
}

/** The day after the last one logged, so a missed day never breaks the plan. */
export function nextDayIndex(logs: WorkoutLog[], program: Program) {
  const last = logs
    .filter((l) => l.programId === program.id)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!last) return 0;
  return (last.dayIndex + 1) % program.days.length;
}

export function buildEntry(logs: WorkoutLog[], item: ProgramItem): LoggedExercise {
  const s = suggest(logs, item);
  return {
    exerciseId: item.exerciseId,
    repsMin: item.repsMin,
    repsMax: item.repsMax,
    note: s.note,
    sets: Array.from({ length: item.sets }, () => ({
      weight: s.weight,
      reps: s.reps,
      done: false,
    })),
  };
}

/** Other exercises for the same muscle, for when equipment is busy or missing. */
export function alternatives(exercises: Exercise[], exerciseId: string) {
  const current = exercises.find((x) => x.id === exerciseId);
  if (!current) return [];
  return exercises.filter((x) => x.muscle === current.muscle && x.id !== exerciseId);
}

const startOfWeek = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
};

export function workoutsThisWeek(logs: WorkoutLog[], now = new Date()) {
  const start = startOfWeek(now).getTime();
  return logs.filter((l) => new Date(l.date).getTime() >= start).length;
}

/** Consecutive weeks (ending this week or last) with at least one workout. */
export function weekStreak(logs: WorkoutLog[], now = new Date()) {
  const weeks = new Set(logs.map((l) => startOfWeek(new Date(l.date)).getTime()));
  const cursor = startOfWeek(now);
  if (!weeks.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 7);
  let streak = 0;
  while (weeks.has(cursor.getTime())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}
