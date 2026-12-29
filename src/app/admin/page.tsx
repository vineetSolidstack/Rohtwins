"use client";

import { useRef, useState } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import { canManage, newId, useExercises, usePrograms, useReady, useSession } from "@/lib/store";
import { MUSCLES, type Exercise, type Program, type ProgramItem } from "@/lib/types";

const BLANK: Exercise = { id: "", name: "", muscle: "Chest", equipment: "", videoUrl: "", instructions: "" };

export default function AdminPage() {
  const ready = useReady();
  const session = useSession();
  const [tab, setTab] = useState<"exercises" | "programs">("exercises");
  const [exercises, setExercises] = useExercises();
  const [programs, setPrograms] = usePrograms();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");

  if (!ready) return null;

  if (!canManage(session)) {
    return (
      <div className="card">
        <h1 className="text-xl font-bold">Owners only</h1>
        <p className="mt-1 text-sm text-muted">Only the app owners can add or change exercises and programs.</p>
      </div>
    );
  }
  const shared = session.mode === "accounts";

  const exportAll = () => {
    const blob = new Blob([JSON.stringify({ exercises, programs }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rohtwins-content.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importAll = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.exercises) || !Array.isArray(data.programs)) throw new Error();
      if (!window.confirm("Replace all current exercises and programs with this file?")) return;
      setExercises(data.exercises);
      setPrograms(data.programs);
      setNotice("Content imported.");
    } catch {
      setNotice("That file is not a Rohtwins content backup.");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Manage content</h1>
        <p className="mt-1 text-sm text-muted">
          {shared
            ? "Add exercises, videos and programs. Every member sees your changes as soon as you save."
            : "Add exercises, videos and programs. Accounts are not set up yet, so this is saved on this device only."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button className={`btn btn-sm ${tab === "exercises" ? "btn-primary" : ""}`} onClick={() => setTab("exercises")}>
          Exercises ({exercises.length})
        </button>
        <button className={`btn btn-sm ${tab === "programs" ? "btn-primary" : ""}`} onClick={() => setTab("programs")}>
          Programs ({programs.length})
        </button>
        <span className="flex-1" />
        <button className="btn btn-sm" onClick={exportAll}>
          Export
        </button>
        <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>
          Import
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importAll(f);
            e.target.value = "";
          }}
        />
      </div>
      {notice && <p className="text-sm text-muted">{notice}</p>}

      {tab === "exercises" ? (
        <ExerciseManager exercises={exercises} setExercises={setExercises} programs={programs} uploads={session.uploads} />
      ) : (
        <ProgramManager programs={programs} setPrograms={setPrograms} exercises={exercises} />
      )}
    </div>
  );
}

function ExerciseManager({
  exercises,
  setExercises,
  programs,
  uploads,
}: {
  exercises: Exercise[];
  setExercises: (next: Exercise[]) => void;
  programs: Program[];
  uploads: boolean;
}) {
  const [form, setForm] = useState<Exercise | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState("");

  const uploadVideo = async (file: File) => {
    setUploadError("");
    setProgress(0);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Upload failed. Try again.");
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", data.uploadUrl);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed. Try again.")));
        xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
        xhr.send(file);
      });
      setForm((f) => (f ? { ...f, videoUrl: data.publicUrl } : f));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      setProgress(null);
    }
  };

  const save = () => {
    if (!form || !form.name.trim()) return;
    const clean: Exercise = {
      ...form,
      name: form.name.trim(),
      equipment: form.equipment.trim() || "Any",
      videoUrl: form.videoUrl?.trim() || undefined,
      instructions: form.instructions?.trim() || undefined,
    };
    if (clean.id) setExercises(exercises.map((x) => (x.id === clean.id ? clean : x)));
    else setExercises([...exercises, { ...clean, id: newId() }]);
    setForm(null);
  };

  const remove = (x: Exercise) => {
    const used = programs.some((p) => p.days.some((d) => d.items.some((i) => i.exerciseId === x.id)));
    const msg = used
      ? `"${x.name}" is used in a program. Delete it anyway?`
      : `Delete "${x.name}"?`;
    if (window.confirm(msg)) setExercises(exercises.filter((e) => e.id !== x.id));
  };

  if (form) {
    return (
      <section className="card space-y-3">
        <h2 className="font-semibold">{form.id ? "Edit exercise" : "New exercise"}</h2>
        <label className="block">
          <span className="label">Name</span>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">Muscle group</span>
            <select className="input" value={form.muscle} onChange={(e) => setForm({ ...form, muscle: e.target.value as Exercise["muscle"] })}>
              {MUSCLES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">Equipment</span>
            <input className="input" placeholder="Dumbbells" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} />
          </label>
        </div>
        <div>
          <label className="block">
            <span className="label">Video{uploads ? " (upload a file or paste a link)" : " link (YouTube or a direct video file)"}</span>
            <input className="input" type="url" placeholder="https://" value={form.videoUrl ?? ""} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
          </label>
          {uploads && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className={`btn btn-sm ${progress !== null ? "pointer-events-none opacity-50" : ""}`}>
                {form.videoUrl ? "Replace with a file" : "Upload a video file"}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="sr-only"
                  disabled={progress !== null}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadVideo(f);
                    e.target.value = "";
                  }}
                />
              </label>
              {progress !== null && (
                <span className="text-sm text-muted" role="status">
                  Uploading… {progress}%
                </span>
              )}
              <span className="text-xs text-muted">MP4, WebM or MOV, up to 500 MB</span>
            </div>
          )}
          {uploadError && (
            <p className="mt-2 text-sm text-danger" role="alert">
              {uploadError}
            </p>
          )}
          {form.videoUrl && progress === null && (
            <div className="mt-3">
              <VideoPlayer url={form.videoUrl} title={form.name || "Preview"} />
            </div>
          )}
        </div>
        <label className="block">
          <span className="label">How to do it</span>
          <textarea className="input" rows={3} value={form.instructions ?? ""} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
        </label>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={save} disabled={!form.name.trim() || progress !== null}>
            Save exercise
          </button>
          <button className="btn" onClick={() => setForm(null)}>
            Cancel
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <button className="btn btn-primary w-full" onClick={() => setForm(BLANK)}>
        + Add exercise
      </button>
      <ul className="card divide-y divide-line py-1">
        {exercises.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{x.name}</p>
              <p className="text-xs text-muted">
                {x.muscle} · {x.equipment} · {x.videoUrl ? "video added" : "no video"}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button className="btn btn-sm" onClick={() => setForm(x)}>
                Edit
              </button>
              <button className="btn btn-sm" aria-label={`Delete ${x.name}`} onClick={() => remove(x)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProgramManager({
  programs,
  setPrograms,
  exercises,
}: {
  programs: Program[];
  setPrograms: (next: Program[]) => void;
  exercises: Exercise[];
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const program = programs.find((p) => p.id === editingId);

  const patch = (next: Program) => setPrograms(programs.map((p) => (p.id === next.id ? next : p)));

  const create = () => {
    const p: Program = { id: newId(), name: "New program", description: "", days: [{ name: "Day 1", items: [] }] };
    setPrograms([...programs, p]);
    setEditingId(p.id);
  };

  if (!program) {
    return (
      <section className="space-y-3">
        <button className="btn btn-primary w-full" onClick={create}>
          + New program
        </button>
        {programs.map((p) => (
          <div key={p.id} className="card flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{p.name}</p>
              <p className="text-xs text-muted">
                {p.days.length} days · {p.days.reduce((n, d) => n + d.items.length, 0)} exercises
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button className="btn btn-sm" onClick={() => setEditingId(p.id)}>
                Edit
              </button>
              <button
                className="btn btn-sm"
                aria-label={`Delete ${p.name}`}
                onClick={() => window.confirm(`Delete "${p.name}"?`) && setPrograms(programs.filter((x) => x.id !== p.id))}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </section>
    );
  }

  const setDay = (di: number, fn: (items: ProgramItem[]) => ProgramItem[]) =>
    patch({ ...program, days: program.days.map((d, i) => (i === di ? { ...d, items: fn(d.items) } : d)) });

  return (
    <section className="space-y-3">
      <button className="btn btn-sm" onClick={() => setEditingId(null)}>
        ← All programs
      </button>
      <div className="card space-y-3">
        <label className="block">
          <span className="label">Program name</span>
          <input className="input" value={program.name} onChange={(e) => patch({ ...program, name: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">Description</span>
          <textarea className="input" rows={2} value={program.description} onChange={(e) => patch({ ...program, description: e.target.value })} />
        </label>
      </div>

      {program.days.map((day, di) => (
        <div key={di} className="card space-y-3">
          <div className="flex gap-2">
            <input
              className="input"
              aria-label={`Day ${di + 1} name`}
              value={day.name}
              onChange={(e) =>
                patch({ ...program, days: program.days.map((d, i) => (i === di ? { ...d, name: e.target.value } : d)) })
              }
            />
            <button
              className="btn shrink-0"
              onClick={() =>
                window.confirm(`Remove "${day.name}"?`) &&
                patch({ ...program, days: program.days.filter((_, i) => i !== di) })
              }
            >
              Remove day
            </button>
          </div>

          {day.items.map((it, ii) => {
            const change = (p: Partial<ProgramItem>) =>
              setDay(di, (items) => items.map((x, i) => (i === ii ? { ...x, ...p } : x)));
            const num = (v: string, min: number) => Math.max(min, Math.round(Number(v)) || min);
            return (
              <div key={ii} className="grid grid-cols-[1fr_1fr_1fr_2.5rem] items-end gap-2 border-t border-line pt-3">
                <select className="input col-span-4" aria-label="Exercise" value={it.exerciseId} onChange={(e) => change({ exerciseId: e.target.value })}>
                  {!exercises.some((x) => x.id === it.exerciseId) && <option value={it.exerciseId}>Removed exercise</option>}
                  {exercises.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                <label className="block"><span className="label">Sets</span><input className="input" type="number" min={1} value={it.sets} onChange={(e) => change({ sets: num(e.target.value, 1) })} /></label>
                <label className="block"><span className="label">Min reps</span><input className="input" type="number" min={1} value={it.repsMin} onChange={(e) => change({ repsMin: num(e.target.value, 1) })} /></label>
                <label className="block"><span className="label">Max reps</span><input className="input" type="number" min={1} value={it.repsMax} onChange={(e) => change({ repsMax: num(e.target.value, 1) })} /></label>
                <button className="btn px-0" aria-label="Remove exercise" onClick={() => setDay(di, (items) => items.filter((_, i) => i !== ii))}>
                  ×
                </button>
              </div>
            );
          })}
          <button
            className="btn btn-sm"
            disabled={exercises.length === 0}
            onClick={() => setDay(di, (items) => [...items, { exerciseId: exercises[0].id, sets: 3, repsMin: 8, repsMax: 12 }])}
          >
            + Add exercise
          </button>
        </div>
      ))}

      <button
        className="btn w-full"
        onClick={() => patch({ ...program, days: [...program.days, { name: `Day ${program.days.length + 1}`, items: [] }] })}
      >
        + Add day
      </button>
    </section>
  );
}
