"use client";

import { useState } from "react";
import type { DayCount } from "@/lib/stats";

const HEIGHT = 96;
const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

// Bars for the last 30 days. The line above names the total, or the day the pointer
// is on. The same figures are below as a table.
export function DayChart({ title, unit, days }: { title: string; unit: string; days: DayCount[] }) {
  const [active, setActive] = useState<number | null>(null);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const highest = Math.max(1, ...days.map(({ count }) => count));
  const shown = active === null ? null : days[active];

  return (
    <section className="panel flex flex-col p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-muted">{title}</h2>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="narrow text-4xl font-extrabold tabular-nums">
          {(shown?.count ?? total).toLocaleString("en-GB")}
        </span>
        <span className="text-sm text-muted">
          {unit} {shown ? `on ${label(shown.day)}` : "in 30 days"}
        </span>
      </p>
      <div className="relative mt-5" onPointerLeave={() => setActive(null)}>
        <span className="absolute -top-1 right-0 -translate-y-full text-xs text-muted tabular-nums">
          {highest.toLocaleString("en-GB")}
        </span>
        <div
          aria-hidden="true"
          className="flex border-t border-b border-border"
          style={{ height: HEIGHT }}
        >
          {days.map(({ day, count }, index) => (
            <div
              key={day}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              className="flex flex-1 items-end justify-center px-px hover:bg-well"
            >
              <div
                className="w-full max-w-3 rounded-t-[3px] bg-accent-text"
                style={{ height: count ? Math.max(3, (count / highest) * (HEIGHT - 6)) : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted">
          <span>{label(days[0].day)}</span>
          <span>{label(days[days.length - 1].day)}</span>
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer py-1 text-muted hover:text-fg">As a table</summary>
        <div className="mt-2 max-h-52 overflow-y-auto">
          <table className="w-full tabular-nums">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-1 font-medium">Day</th>
                <th className="py-1 text-right font-medium">{title}</th>
              </tr>
            </thead>
            <tbody>
              {days.toReversed().map(({ day, count }) => (
                <tr key={day} className="border-t border-border">
                  <td className="py-1">{label(day)}</td>
                  <td className="py-1 text-right">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
