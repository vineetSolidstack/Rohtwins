"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import {
  newId,
  useActiveProgramId,
  useDraft,
  useExercises,
  useLogs,
  usePrograms,
  useReady,
} from "@/lib/store";
import { alternatives, buildEntry, nextDayIndex } from "@/lib/training";
import type { LoggedSet, WorkoutLog } from "@/lib/types";

const REST_SECONDS = 90;

export default function WorkoutPage() {
  const ready = useReady();
  const [programs] = usePrograms();
  const [activeId, setActiveId] = useActiveProgramId();
  const [exercises] = useExercises();
  const [logs, setLogs] = useLogs();
  const [draft, setDraft] = useDraft();
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [swapFor, setSwapFor] = useState<number | null>(null);
  const [videoFor, setVideoFor] = useState<number | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (restEnd === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [restEnd]);

  if (!ready) return null;

  const program = programs.find((p) => p.id === activeId) ?? programs[0];
  const name = (id: string) => exercises.find((x) => x.id === id)?.name ?? "Removed exercise";

  if (!program) {
    return (
      <div className="card">
        <h1 className="text-xl font-bold">No program yet</h1>
        <p className="mt-1 text-sm text-muted">Create one to start logging workouts.</p>
        <Link href="/admin" className="btn btn-primary mt-4">
          Create a program
        </Link>
      </div>
    );
  }

  // ---- Not started: choose program and day ----
  if (!draft) {
    const suggested = nextDayIndex(logs, program);
    const dayIndex = pickedDay !== null && pickedDay < program.days.length ? pickedDay : suggested;
    const day = program.days[dayIndex];

    const start = () => {
      setJustSaved(false);
      setDraft({
        id: newId(),
        date: new Date().toISOString(),
        programId: program.id,
        dayIndex,
        dayName: day.name,
        entries: day.items.map((item) => buildEntry(logs, item)),
      });
    };

    return (
      <div className="space-y-4">
        {justSaved && (
          <div className="card border-accent/50 text-sm">
            Workout saved. See your numbers on the{" "}
            <Link href="/progress" className="text-accent">
              Progress
            </Link>{" "}
            page.
          </div>
        )}
        <div className="card">
          <label className="label" htmlFor="program">
            Program
          </label>
          <select
            id="program"
            className="input"
            value={program.id}
            onChange={(e) => {
              setActiveId(e.target.value);
              setPickedDay(null);
            }}
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {program.description && <p className="mt-2 text-sm text-muted">{program.description}</p>}

          {program.days.length === 0 ? (
            <p className="mt-4 text-sm text-muted">This program has no days yet. Add some in Manage content.</p>
          ) : (
            <>
              <p className="label mt-4">Day</p>
              <div className="flex flex-wrap gap-2">
                {program.days.map((d, i) => (
                  <button
                    key={i}
                    className={`btn btn-sm ${i === dayIndex ? "btn-primary" : ""}`}
                    onClick={() => setPickedDay(i)}
                  >
                    {d.name}
                    {i === suggested ? " · next up" : ""}
                  </button>
                ))}
              </div>
              <ul className="mt-4 space-y-1.5 text-sm">
                {day.items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span>{name(it.exerciseId)}</span>
                    <span className="text-muted">
                      {it.sets} x {it.repsMin}-{it.repsMax}
                    </span>
                  </li>
                ))}
              </ul>
              <button className="btn btn-primary mt-5 w-full" onClick={start} disabled={day.items.length === 0}>
                Start {day.name}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ---- In progress ----
  const update = (fn: (d: WorkoutLog) => WorkoutLog) => setDraft((d) => (d ? fn(d) : d));

  const setField = (ei: number, si: number, patch: Partial<LoggedSet>) =>
    update((d) => ({
      ...d,
      entries: d.entries.map((en, i) =>
        i !== ei ? en : { ...en, sets: en.sets.map((s, j) => (j !== si ? s : { ...s, ...patch })) },
      ),
    }));

  const toggleDone = (ei: number, si: number) => {
    const wasDone = draft.entries[ei].sets[si].done;
    setField(ei, si, { done: !wasDone });
    setNow(Date.now());
    setRestEnd(wasDone ? null : Date.now() + REST_SECONDS * 1000);
  };

  const addSet = (ei: number) =>
    update((d) => ({
      ...d,
      entries: d.entries.map((en, i) => {
        if (i !== ei) return en;
        const last = en.sets[en.sets.length - 1];
        return { ...en, sets: [...en.sets, { weight: last?.weight ?? 0, reps: last?.reps ?? en.repsMin, done: false }] };
      }),
    }));

  const swap = (ei: number, exerciseId: string) => {
    update((d) => ({
      ...d,
      entries: d.entries.map((en, i) => {
        if (i !== ei) return en;
        const fresh = buildEntry(logs, {
          exerciseId,
          sets: en.sets.length,
          repsMin: en.repsMin,
          repsMax: en.repsMax,
        });
        return fresh;
      }),
    }));
    setSwapFor(null);
  };

  const doneCount = draft.entries.reduce((n, en) => n + en.sets.filter((s) => s.done).length, 0);
  const totalCount = draft.entries.reduce((n, en) => n + en.sets.length, 0);

  const finish = () => {
    if (doneCount === 0) return;
    setLogs((all) => [...all, { ...draft, date: new Date().toISOString() }]);
    setDraft(null);
    setRestEnd(null);
    setPickedDay(null);
    setJustSaved(true);
  };

  const cancel = () => {
    if (window.confirm("Discard this workout? Nothing from it will be saved.")) {
      setDraft(null);
      setRestEnd(null);
    }
  };

  const restLeft = restEnd === null ? 0 : Math.max(0, Math.ceil((restEnd - now) / 1000));

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{draft.dayName}</h1>
          <p className="text-sm text-muted">
            {doneCount} of {totalCount} sets done
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={cancel}>
          Discard
        </button>
      </div>

      {draft.entries.map((en, ei) => {
        const ex = exercises.find((x) => x.id === en.exerciseId);
        const alts = alternatives(exercises, en.exerciseId);
        return (
          <section key={ei} className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{name(en.exerciseId)}</h2>
                <p className="text-xs text-muted">
                  Target {en.repsMin}-{en.repsMax} reps{ex ? ` · ${ex.equipment}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {ex?.videoUrl && (
                  <button className="btn btn-sm" onClick={() => setVideoFor(videoFor === ei ? null : ei)}>
                    {videoFor === ei ? "Hide video" : "Video"}
                  </button>
                )}
                {alts.length > 0 && (
                  <button className="btn btn-sm" onClick={() => setSwapFor(swapFor === ei ? null : ei)}>
                    Swap
                  </button>
                )}
              </div>
            </div>

            <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">{en.note}</p>

            {videoFor === ei && ex?.videoUrl && (
              <div className="mt-3">
                <VideoPlayer url={ex.videoUrl} title={ex.name} />
              </div>
            )}

            {swapFor === ei && (
              <div className="mt-3 flex flex-wrap gap-2">
                {alts.map((a) => (
                  <button key={a.id} className="btn btn-sm" onClick={() => swap(ei, a.id)}>
                    {a.name}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-[2rem_1fr_1fr_4.5rem] gap-2 text-xs text-muted">
                <span>Set</span>
                <span>kg</span>
                <span>Reps</span>
                <span />
              </div>
              {en.sets.map((s, si) => (
                <div key={si} className="grid grid-cols-[2rem_1fr_1fr_4.5rem] items-center gap-2">
                  <span className="text-sm text-muted">{si + 1}</span>
                  <input
                    className="input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={0.5}
                    aria-label={`Set ${si + 1} weight in kg`}
                    value={s.weight}
                    onChange={(e) => setField(ei, si, { weight: Math.max(0, Number(e.target.value)) })}
                  />
                  <input
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label={`Set ${si + 1} reps`}
                    value={s.reps}
                    onChange={(e) => setField(ei, si, { reps: Math.max(0, Math.round(Number(e.target.value))) })}
                  />
                  <button
                    className={`btn ${s.done ? "btn-primary" : ""}`}
                    aria-pressed={s.done}
                    onClick={() => toggleDone(ei, si)}
                  >
                    {s.done ? "Done" : "Log"}
                  </button>
                </div>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm mt-3" onClick={() => addSet(ei)}>
              + Add set
            </button>
          </section>
        );
      })}

      <button className="btn btn-primary w-full" onClick={finish} disabled={doneCount === 0}>
        Finish workout
      </button>

      {restEnd !== null && restLeft > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-10 mx-auto flex w-[min(92%,24rem)] items-center justify-between rounded-2xl border border-line bg-surface-2 px-4 py-3 shadow-xl sm:bottom-6">
          <span className="text-sm text-muted">Rest</span>
          <span className="font-mono text-xl font-semibold">
            {Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, "0")}
          </span>
          <button className="btn btn-sm" onClick={() => setRestEnd(null)}>
            Skip
          </button>
        </div>
      )}
    </div>
  );
}
