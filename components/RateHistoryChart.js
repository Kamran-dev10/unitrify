"use client";

import { useState } from "react";

const W = 600;
const H = 160;
const PAD = 10;

const dayText = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

// 30-day line chart of one exchange rate. Points are placed by date, so a missing day shows as a longer step.
// Props: points [{ date, value, text }] (oldest first), from, to: currency codes.
export default function RateHistoryChart({ points, from, to }) {
  const [active, setActive] = useState(null);
  const times = points.map((p) => Date.parse(p.date));
  const values = points.map((p) => p.value);
  const [t0, t1] = [times[0], times.at(-1)];
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const xy = points.map((p, i) => [
    PAD + ((times[i] - t0) / (t1 - t0)) * (W - 2 * PAD),
    max === min ? H / 2 : H - PAD - ((p.value - min) / (max - min)) * (H - 2 * PAD),
  ]);
  const low = points[values.indexOf(min)];
  const high = points[values.indexOf(max)];
  const shown = active === null ? points.length - 1 : active;

  function pick(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    setActive(xy.reduce((best, [px], i) => (Math.abs(px - x) < Math.abs(xy[best][0] - x) ? i : best), 0));
  }
  function onKeyDown(e) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive(Math.min(points.length - 1, Math.max(0, shown + step)));
  }

  return (
    <figure className="mt-4 rounded-card border border-line bg-surface p-5 shadow-card">
      <p aria-live="polite" className="text-sm text-muted">
        {dayText(points[shown].date)}:{" "}
        <span className="font-semibold text-ink">
          1 {from} = {points[shown].text} {to}
        </span>
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        tabIndex={0}
        aria-label={`Line chart of 1 ${from} in ${to} from ${dayText(points[0].date)} to ${dayText(points.at(-1).date)}. Lowest ${low.text}, highest ${high.text}. Use the left and right arrow keys to read each day.`}
        className="mt-3 block h-auto w-full touch-pan-y"
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        {[PAD, H - PAD].map((y) => (
          <line key={y} x1={0} x2={W} y1={y} y2={y} className="stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        {active !== null && <line x1={xy[active][0]} x2={xy[active][0]} y1={0} y2={H} className="stroke-field" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
        <polyline
          points={xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
          fill="none"
          className="stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={xy[shown][0]} cy={xy[shown][1]} r={5} className="fill-accent stroke-surface" strokeWidth={2} />
      </svg>
      <div className="mt-1 flex justify-between text-sm text-muted" aria-hidden="true">
        <span>{dayText(points[0].date)}</span>
        <span>{dayText(points.at(-1).date)}</span>
      </div>
      <figcaption className="mt-3 text-sm leading-relaxed text-muted">
        Lowest: {low.text} on {dayText(low.date)}. Highest: {high.text} on {dayText(high.date)}. Daily history comes from
        the open{" "}
        <a href="https://github.com/fawazahmed0/exchange-api" className="underline transition-colors hover:text-accent">
          exchange-api project
        </a>
        , so it can differ slightly from the rate above.
      </figcaption>
    </figure>
  );
}
