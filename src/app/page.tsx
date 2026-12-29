"use client";

import Link from "next/link";
import { dayTotals, mealById, SLOTS } from "@/lib/nutrition";
import {
  useActiveProgramId,
  useDraft,
  useLogs,
  useMealPlan,
  usePrograms,
  useReady,
  useSession,
  canManage,
} from "@/lib/store";
import { nextDayIndex, weekStreak, workoutsThisWeek } from "@/lib/training";

const LINKS = [
  { href: "/exercises", title: "Exercise library", text: "Videos and how-to for every movement." },
  { href: "/supplements", title: "Supplement check", text: "A short quiz. Evidence-based picks only." },
  { href: "/admin", title: "Manage content", text: "Add exercises, videos and programs.", manage: true },
];

export default function Home() {
  const ready = useReady();
  const session = useSession();
  const [programs] = usePrograms();
  const [activeId] = useActiveProgramId();
  const [logs] = useLogs();
  const [draft] = useDraft();
  const [plan] = useMealPlan();

  const program = programs.find((p) => p.id === activeId) ?? programs[0];
  const day = program ? program.days[nextDayIndex(logs, program)] : undefined;
  const today = ready && plan ? plan.days[(new Date().getDay() + 6) % 7] : undefined;

  return (
    <div className="space-y-4">
      <section className="card">
        <p className="text-sm text-muted">
          {session.user ? `Hi ${session.user.name.split(" ")[0]} · ` : ""}
          {draft ? "Workout in progress" : "Next workout"}
        </p>
        {program && day ? (
          <>
            <h1 className="mt-1 text-2xl font-bold">{draft ? draft.dayName : day.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {program.name} · {day.items.length} exercises
            </p>
            <Link href="/workout" className="btn btn-primary mt-4 w-full sm:w-auto">
              {draft ? "Continue workout" : "Start workout"}
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-1 text-2xl font-bold">No program yet</h1>
            {canManage(session) ? (
              <Link href="/admin" className="btn btn-primary mt-4">
                Create a program
              </Link>
            ) : (
              <p className="mt-2 text-sm text-muted">Programs are on the way. Check back soon.</p>
            )}
          </>
        )}
      </section>

      <section className="grid grid-cols-3 gap-3">
        <Stat label="This week" value={ready ? workoutsThisWeek(logs) : 0} unit="workouts" />
        <Stat label="Streak" value={ready ? weekStreak(logs) : 0} unit="weeks" />
        <Stat label="All time" value={ready ? logs.length : 0} unit="workouts" />
      </section>

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Today&apos;s meals</h2>
          <Link href="/meals" className="text-sm text-accent">
            {today ? "Open plan" : "Build a plan"}
          </Link>
        </div>
        {today ? (
          <>
            <ul className="mt-3 space-y-2 text-sm">
              {SLOTS.map((slot) => (
                <li key={slot} className="flex justify-between gap-3">
                  <span className="capitalize text-muted">{slot}</span>
                  <span className="text-right">{mealById(today[slot].mealId)?.name}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted">
              About {dayTotals(today).kcal} kcal · {dayTotals(today).protein} g protein
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Get a week of meals matched to your calories, diet and budget, with a grocery list.
          </p>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {LINKS.filter((l) => !("manage" in l) || canManage(session)).map((l) => (
          <Link key={l.href} href={l.href} className="card block hover:border-[#4a4b4f]">
            <h3 className="font-semibold">{l.title}</h3>
            <p className="mt-1 text-sm text-muted">{l.text}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="card">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted">{unit}</p>
    </div>
  );
}
