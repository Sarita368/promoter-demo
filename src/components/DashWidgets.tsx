import { useEffect, useState } from "react";
import { fmtDateTime } from "../lib/format";
import type { EventRow } from "../lib/types";

/** Live time, plus a countdown to the next event */
export function Clock({ next }: { next?: EventRow }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const left = next ? Math.max(0, new Date(next.event_date).getTime() - now.getTime()) : 0;
  const parts = [
    ["days", Math.floor(left / 86400000)],
    ["hrs", Math.floor(left / 3600000) % 24],
    ["mins", Math.floor(left / 60000) % 60],
    ["secs", Math.floor(left / 1000) % 60],
  ] as const;

  return (
    <>
      <div className="card">
        <p className="clock">{now.toLocaleTimeString("en-GB")}</p>
        <p className="muted small">
          {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </div>
      {next && (
        <div className="card">
          <p className="muted small">Next event</p>
          <strong>{next.title}</strong>
          <div className="countdown">
            {parts.map(([label, n]) => (
              <span key={label}>
                <b>{n}</b>
                {label}
              </span>
            ))}
          </div>
          <p className="muted small">{fmtDateTime(next.event_date)}</p>
        </div>
      )}
    </>
  );
}

/** Month view with event days highlighted */
export function Calendar({ events }: { events: EventRow[] }) {
  const today = new Date();
  const [offset, setOffset] = useState(0);
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const blanks = (first.getDay() + 6) % 7; // weeks start on Monday

  return (
    <div className="card">
      <div className="cal-head">
        <button type="button" onClick={() => setOffset(offset - 1)} aria-label="Previous month">‹</button>
        <strong>{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</strong>
        <button type="button" onClick={() => setOffset(offset + 1)} aria-label="Next month">›</button>
      </div>
      <div className="cal">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="muted">{d}</span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = new Date(first.getFullYear(), first.getMonth(), i + 1).toDateString();
          const titles = events
            .filter((e) => new Date(e.event_date).toDateString() === date)
            .map((e) => e.title);
          const cls = titles.length ? "cal-event" : date === today.toDateString() ? "cal-today" : "";
          return (
            <span key={i} className={cls} title={titles.join(", ") || undefined}>
              {i + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
}

const COLOURS = ["#ff4d8d", "#7d5aff", "#3ec6e0", "#f5b945", "#4fd18b", "#6b6580"];

/** Pie chart of the top five entries, with the rest grouped as "Other places" */
export function Pie({ title, data }: { title: string; data: [string, number][] }) {
  const total = data.reduce((sum, [, n]) => sum + n, 0);
  if (!total) return null;
  const rest = data.slice(5).reduce((sum, [, n]) => sum + n, 0);
  const slices: [string, number][] = rest ? [...data.slice(0, 5), ["Other places", rest]] : data.slice(0, 5);

  let done = 0;
  const stops = slices.map(([, n], i) => {
    const from = (done / total) * 100;
    done += n;
    return `${COLOURS[i]} ${from}% ${(done / total) * 100}%`;
  });

  return (
    <div className="card">
      <strong>{title}</strong>
      <div className="pie" style={{ background: `conic-gradient(${stops.join(", ")})` }} />
      <ul className="legend">
        {slices.map(([name, n], i) => (
          <li key={name}>
            <i style={{ background: COLOURS[i] }} />
            {name}
            <b>{n}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Percentage dial */
export function Ring({ value, of, size = 120 }: { value: number; of: number; size?: number }) {
  const pct = of ? Math.round((value / of) * 100) : 0;
  return (
    <div
      className="ring"
      role="img"
      aria-label={`${pct}% arrived`}
      style={{ width: size, height: size, background: `conic-gradient(#ff4d8d ${pct}%, rgba(255,255,255,0.08) 0)` }}
    >
      <span>{pct}%</span>
    </div>
  );
}
