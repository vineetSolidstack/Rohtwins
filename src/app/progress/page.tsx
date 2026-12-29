"use client";

import { useState } from "react";
import LineChart from "@/components/LineChart";
import { useBody, useExercises, useLogs, useReady } from "@/lib/store";
import { bestSet, est1rm, history } from "@/lib/training";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local

export default function ProgressPage() {
  const ready = useReady();
  const [logs] = useLogs();
  const [exercises] = useExercises();
  const [body, setBody] = useBody();
  const [weight, setWeight] = useState("");
  const [picked, setPicked] = useState("");

  if (!ready) return null;

  const trained = exercises.filter((x) => history(logs, x.id).length > 0);
  const exerciseId = trained.some((x) => x.id === picked) ? picked : (trained[0]?.id ?? "");
  const strength = history(logs, exerciseId)
    .reverse()
    .map((h) => {
      const b = bestSet(h.sets);
      return { date: h.date, value: est1rm(b.weight, b.reps) };
    });

  const saveWeight = () => {
    const kg = Number(weight);
    if (!kg || kg < 20 || kg > 400) return;
    const date = today();
    setBody((all) =>
      [...all.filter((b) => b.date !== date), { date, weightKg: kg }].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    );
    setWeight("");
  };

  const recent = logs.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Progress</h1>

      <section className="card">
        <h2 className="font-semibold">Strength</h2>
        <p className="text-sm text-muted">Estimated one-rep max from your best set each session.</p>
        {trained.length === 0 ? (
          <p className="py-6 text-sm text-muted">Finish a workout to see your strength trend here.</p>
        ) : (
          <>
            <select
              className="input mt-3"
              aria-label="Exercise"
              value={exerciseId}
              onChange={(e) => setPicked(e.target.value)}
            >
              {trained.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <div className="mt-3">
              <LineChart points={strength} unit="kg" />
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2 className="font-semibold">Body weight</h2>
        <div className="mt-3 flex gap-2">
          <input
            className="input"
            type="number"
            inputMode="decimal"
            step={0.1}
            placeholder="Today's weight in kg"
            aria-label="Today's weight in kg"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveWeight()}
          />
          <button className="btn btn-primary" onClick={saveWeight}>
            Save
          </button>
        </div>
        <div className="mt-3">
          <LineChart points={body.map((b) => ({ date: b.date, value: b.weightKg }))} unit="kg" />
        </div>
      </section>

      <section className="card">
        <h2 className="font-semibold">Recent workouts</h2>
        {recent.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing logged yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line text-sm">
            {recent.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 py-2">
                <span>{l.dayName}</span>
                <span className="text-muted">
                  {l.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)} sets ·{" "}
                  {new Date(l.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
