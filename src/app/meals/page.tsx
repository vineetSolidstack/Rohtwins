"use client";

import { useState } from "react";
import {
  dayTotals,
  generatePlan,
  groceryList,
  mealById,
  SLOTS,
  swapMeal,
  targets,
} from "@/lib/nutrition";
import { useMealPlan, useProfile, useReady } from "@/lib/store";
import type { MealSlot, Profile } from "@/lib/types";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DEFAULT_PROFILE: Profile = {
  sex: "male",
  age: 25,
  heightCm: 175,
  weightKg: 75,
  activity: "moderate",
  goal: "gain",
  diet: "nonveg",
  cuisine: "any",
  budget: false,
};

/** Grams and millilitres to the nearest 5, countable items to the nearest half. */
const portionQty = (qty: number, unit: string) =>
  unit === "g" || unit === "ml"
    ? Math.max(5, Math.round(qty / 5) * 5)
    : Math.max(0.5, Math.round(qty * 2) / 2);

export default function MealsPage() {
  const ready = useReady();
  const [profile, setProfile] = useProfile();
  const [plan, setPlan] = useMealPlan();
  const [editing, setEditing] = useState(false);
  const [pickedDay, setDay] = useState<number | null>(null);
  const [view, setView] = useState<"plan" | "grocery">("plan");

  if (!ready) return null;

  if (!profile || !plan || editing) {
    return (
      <ProfileForm
        initial={profile ?? DEFAULT_PROFILE}
        onCancel={profile && plan ? () => setEditing(false) : undefined}
        onSave={(p) => {
          setProfile(p);
          setPlan(generatePlan(p));
          setEditing(false);
        }}
      />
    );
  }

  const day = pickedDay ?? (new Date().getDay() + 6) % 7;
  const t = targets(profile);
  const meals = plan.days[day];
  const totals = dayTotals(meals);

  const swap = (slot: MealSlot) =>
    setPlan({
      days: plan.days.map((d, i) =>
        i !== day ? d : { ...d, [slot]: swapMeal(profile, slot, d[slot].mealId) },
      ),
    });

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Meal plan</h1>
        <button className="btn btn-sm" onClick={() => setEditing(true)}>
          Edit details
        </button>
      </div>

      <section className="card">
        <p className="text-sm text-muted">{DAYS[day]} plan against your daily target</p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Macro label={`of ${t.kcal} kcal`} value={totals.kcal} />
          <Macro label={`protein, aim for ${t.protein} g or more`} value={`${totals.protein} g`} />
          <Macro label="carbs" value={`${totals.carbs} g`} />
          <Macro label="fat" value={`${totals.fat} g`} />
        </div>
        {t.note && <p className="mt-3 text-sm text-muted">{t.note}</p>}
      </section>

      <div className="flex gap-2">
        <button className={`btn btn-sm ${view === "plan" ? "btn-primary" : ""}`} onClick={() => setView("plan")}>
          Week plan
        </button>
        <button className={`btn btn-sm ${view === "grocery" ? "btn-primary" : ""}`} onClick={() => setView("grocery")}>
          Grocery list
        </button>
      </div>

      {view === "plan" ? (
        <>
          <div className="grid grid-cols-7 gap-1">
            {DAYS.map((d, i) => (
              <button
                key={d}
                className={`btn btn-sm px-0 ${i === day ? "btn-primary" : ""}`}
                onClick={() => setDay(i)}
              >
                {d}
              </button>
            ))}
          </div>

          {SLOTS.map((slot) => {
            const meal = mealById(meals[slot].mealId);
            if (!meal) return null;
            const m = meals[slot].mult;
            return (
              <section key={slot} className="card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted">{slot}</p>
                    <h2 className="mt-0.5 font-semibold">{meal.name}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {Math.round(meal.kcal * m)} kcal · {Math.round(meal.protein * m)} g protein
                    </p>
                  </div>
                  <button className="btn btn-sm shrink-0" onClick={() => swap(slot)}>
                    Swap
                  </button>
                </div>
                <ul className="mt-3 space-y-1 text-sm">
                  {meal.ingredients.map((ing) => (
                    <li key={ing.name} className="flex justify-between gap-3">
                      <span>{ing.name}</span>
                      <span className="text-muted">
                        {portionQty(ing.qty * m, ing.unit)}{" "}
                        {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <p className="text-sm text-muted">Nutrition figures are estimates.</p>
          <button className="btn w-full" onClick={() => setPlan(generatePlan(profile, Math.floor(Math.random() * 6) + 1))}>
            Shuffle the whole week
          </button>
        </>
      ) : (
        <section className="card">
          <h2 className="font-semibold">Everything for the week</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {groceryList(plan).map((ing) => (
              <li key={`${ing.name}${ing.unit}`} className="flex justify-between gap-3 py-2">
                <span>{ing.name}</span>
                <span className="text-muted">
                  {ing.qty} {ing.unit}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Macro({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-surface-2 py-2">
      <p className="text-lg font-semibold">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

function ProfileForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Profile;
  onSave: (p: Profile) => void;
  onCancel?: () => void;
}) {
  const [p, setP] = useState(initial);
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setP({ ...p, [key]: value });
  const valid = p.age >= 13 && p.age <= 90 && p.heightCm >= 120 && p.heightCm <= 230 && p.weightKg >= 30 && p.weightKg <= 250;

  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSave(p);
      }}
    >
      <div>
        <h1 className="text-2xl font-bold">Build your meal plan</h1>
        <p className="mt-1 text-sm text-muted">Used to work out your calories and pick meals that fit you.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Sex">
          <select className="input" value={p.sex} onChange={(e) => set("sex", e.target.value as Profile["sex"])}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </Field>
        <Field label="Age">
          <input className="input" type="number" inputMode="numeric" value={p.age} onChange={(e) => set("age", Number(e.target.value))} />
        </Field>
        <Field label="Height (cm)">
          <input className="input" type="number" inputMode="numeric" value={p.heightCm} onChange={(e) => set("heightCm", Number(e.target.value))} />
        </Field>
        <Field label="Weight (kg)">
          <input className="input" type="number" inputMode="decimal" step={0.1} value={p.weightKg} onChange={(e) => set("weightKg", Number(e.target.value))} />
        </Field>
        <Field label="Activity">
          <select className="input" value={p.activity} onChange={(e) => set("activity", e.target.value as Profile["activity"])}>
            <option value="light">Light (1-2 workouts a week)</option>
            <option value="moderate">Moderate (3-4 a week)</option>
            <option value="high">High (5+ a week)</option>
          </select>
        </Field>
        <Field label="Goal">
          <select className="input" value={p.goal} onChange={(e) => set("goal", e.target.value as Profile["goal"])}>
            <option value="lose">Lose fat</option>
            <option value="maintain">Maintain</option>
            <option value="gain">Build muscle</option>
          </select>
        </Field>
        <Field label="Diet">
          <select className="input" value={p.diet} onChange={(e) => set("diet", e.target.value as Profile["diet"])}>
            <option value="nonveg">I eat everything</option>
            <option value="veg">Vegetarian</option>
            <option value="vegan">Vegan</option>
          </select>
        </Field>
        <Field label="Food style">
          <select className="input" value={p.cuisine} onChange={(e) => set("cuisine", e.target.value as Profile["cuisine"])}>
            <option value="any">Mixed</option>
            <option value="indian">Indian</option>
            <option value="western">Western</option>
          </select>
        </Field>
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={p.budget} onChange={(e) => set("budget", e.target.checked)} />
        Keep it budget-friendly
      </label>

      {!valid && <p className="text-sm text-danger">Check age, height and weight.</p>}

      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" type="submit" disabled={!valid}>
          Create my plan
        </button>
        {onCancel && (
          <button className="btn" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
