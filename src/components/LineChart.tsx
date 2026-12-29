"use client";

import { useEffect, useRef, useState } from "react";

export interface Point {
  date: string; // ISO
  value: number;
}

const H = 220;
const PAD = { top: 16, right: 52, bottom: 28, left: 40 };

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

function niceTicks(min: number, max: number) {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const rough = (max - min) / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? rough;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

/** Single-series trend line with hover readout and a table view. */
export default function LineChart({ points, unit }: { points: Point[]; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [W, setW] = useState(360);
  const boxRef = useRef<HTMLDivElement>(null);
  const empty = points.length === 0;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(240, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [empty]);

  if (empty) {
    return <p className="py-8 text-center text-sm text-muted">No data yet.</p>;
  }

  const values = points.map((p) => p.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) =>
    PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - ((v - lo) / (hi - lo)) * innerH;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.value)}`).join(" ");
  const last = points.length - 1;
  const fmt = (v: number) => `${Math.round(v * 10) / 10} ${unit}`;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let nearest = 0;
    points.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(nearest) - px)) nearest = i;
    });
    setHover(nearest);
  };

  return (
    <div>
      <div className="relative" ref={boxRef}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none"
          role="img"
          aria-label={`Trend in ${unit}, latest ${fmt(points[last].value)}`}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">
                {t}
              </text>
            </g>
          ))}
          <text x={x(0)} y={H - 8} textAnchor={points.length === 1 ? "middle" : "start"} fontSize={12} fill="var(--muted)">
            {shortDate(points[0].date)}
          </text>
          {points.length > 1 && (
            <text x={x(last)} y={H - 8} textAnchor="end" fontSize={12} fill="var(--muted)">
              {shortDate(points[last].date)}
            </text>
          )}

          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--muted)" strokeWidth={1} />
          )}
          <path d={path} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(last)} cy={y(points[last].value)} r={5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
          <text x={x(last) + 10} y={y(points[last].value) + 4} fontSize={13} fontWeight={600} fill="var(--text)">
            {Math.round(points[last].value * 10) / 10}
          </text>
          {hover !== null && hover !== last && (
            <circle cx={x(hover)} cy={y(points[hover].value)} r={5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs shadow-lg"
            style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}
          >
            <div className="font-semibold">{fmt(points[hover].value)}</div>
            <div className="text-muted">{shortDate(points[hover].date)}</div>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Show as table</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-muted">
            <tr>
              <th className="py-1 font-normal">Date</th>
              <th className="py-1 font-normal">Value</th>
            </tr>
          </thead>
          <tbody>
            {points
              .slice()
              .reverse()
              .map((p) => (
                <tr key={p.date} className="border-t border-line">
                  <td className="py-1">{shortDate(p.date)}</td>
                  <td className="py-1">{fmt(p.value)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
