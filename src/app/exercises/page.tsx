"use client";

import { useState } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import { useExercises } from "@/lib/store";
import { MUSCLES, type Muscle } from "@/lib/types";

export default function ExercisesPage() {
  const [exercises] = useExercises();
  const [muscle, setMuscle] = useState<Muscle | "All">("All");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const shown = exercises.filter(
    (x) =>
      (muscle === "All" || x.muscle === muscle) &&
      x.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Exercise library</h1>
      <input
        className="input"
        placeholder="Search exercises"
        aria-label="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {(["All", ...MUSCLES] as const).map((m) => (
          <button
            key={m}
            className={`btn btn-sm ${muscle === m ? "btn-primary" : ""}`}
            onClick={() => setMuscle(m)}
          >
            {m}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="text-sm text-muted">No exercises match.</p>}

      <ul className="space-y-3">
        {shown.map((x) => (
          <li key={x.id} className="card">
            <button
              className="flex w-full items-center justify-between gap-3 text-left"
              aria-expanded={open === x.id}
              onClick={() => setOpen(open === x.id ? null : x.id)}
            >
              <span>
                <span className="block font-semibold">{x.name}</span>
                <span className="text-xs text-muted">
                  {x.muscle} · {x.equipment}
                </span>
              </span>
              <span className="chip">{x.videoUrl ? "Video" : "No video yet"}</span>
            </button>
            {open === x.id && (
              <div className="mt-3 space-y-3">
                {x.videoUrl && <VideoPlayer url={x.videoUrl} title={x.name} />}
                {x.instructions && <p className="text-sm">{x.instructions}</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
