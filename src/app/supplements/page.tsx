"use client";

import { useState } from "react";
import { recommend, type QuizAnswers, type QuizResult } from "@/lib/supplements";

const START: QuizAnswers = {
  goal: "muscle",
  under18: false,
  medical: false,
  diet: "nonveg",
  proteinGap: false,
  caffeineOk: true,
  lowSun: false,
  eatsFish: true,
};

export default function SupplementsPage() {
  const [a, setA] = useState(START);
  const [result, setResult] = useState<QuizResult | null>(null);
  const set = <K extends keyof QuizAnswers>(key: K, value: QuizAnswers[K]) => {
    setA({ ...a, [key]: value });
    setResult(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Supplement check</h1>
        <p className="mt-1 text-sm text-muted">
          Most supplements do nothing. This only suggests the few with solid research behind them.
        </p>
      </div>

      <section className="card space-y-4">
        <label className="block">
          <span className="label">Main goal</span>
          <select className="input" value={a.goal} onChange={(e) => set("goal", e.target.value as QuizAnswers["goal"])}>
            <option value="muscle">Build muscle and strength</option>
            <option value="fatloss">Lose fat</option>
            <option value="general">General health and fitness</option>
          </select>
        </label>
        <label className="block">
          <span className="label">Diet</span>
          <select className="input" value={a.diet} onChange={(e) => set("diet", e.target.value as QuizAnswers["diet"])}>
            <option value="nonveg">I eat everything</option>
            <option value="veg">Vegetarian</option>
            <option value="vegan">Vegan</option>
          </select>
        </label>
        <Check label="I am under 18" checked={a.under18} onChange={(v) => set("under18", v)} />
        <Check
          label="I have a health condition, take regular medication, or am pregnant or breastfeeding"
          checked={a.medical}
          onChange={(v) => set("medical", v)}
        />
        <Check label="I struggle to eat enough protein from food" checked={a.proteinGap} onChange={(v) => set("proteinGap", v)} />
        <Check label="Caffeine sits fine with me" checked={a.caffeineOk} onChange={(v) => set("caffeineOk", v)} />
        <Check label="I get little sun most of the year" checked={a.lowSun} onChange={(v) => set("lowSun", v)} />
        <Check label="I eat oily fish about once a week or more" checked={a.eatsFish} onChange={(v) => set("eatsFish", v)} />
        <button className="btn btn-primary w-full" onClick={() => setResult(recommend(a))}>
          Show my recommendations
        </button>
      </section>

      {result && (
        <section className="space-y-3" aria-live="polite">
          {result.blocked && <div className="card text-sm">{result.blocked}</div>}

          {!result.blocked && result.items.length === 0 && (
            <div className="card text-sm">
              Nothing to add. Your answers suggest food, sleep and training already cover you.
            </div>
          )}

          {result.items.map((r) => (
            <div key={r.name} className="card">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold">{r.name}</h2>
                <span className="chip shrink-0">{r.evidence} evidence</span>
              </div>
              <p className="mt-2 text-sm">{r.why}</p>
              <p className="mt-2 text-sm text-muted">{r.how}</p>
            </div>
          ))}

          {result.skip.length > 0 && (
            <div className="card">
              <h2 className="font-semibold">Save your money on</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {result.skip.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-muted">
            General information, not medical advice. Stop and see a doctor if a supplement makes you feel unwell.
          </p>
        </section>
      )}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
