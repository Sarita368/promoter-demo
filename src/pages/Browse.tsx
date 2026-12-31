import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import EventCard from "../components/EventCard";
import { useCities, useUpcomingEvents } from "../lib/data";
import { GENRES } from "../lib/genres";

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const city = params.get("city") ?? "";
  const genre = params.get("genre") ?? "";

  const { events, state } = useUpcomingEvents();
  const { cities } = useCities();

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return events.filter((e) => {
      if (city && e.city_slug !== city) return false;
      if (genre && e.genre !== genre) return false;
      if (!needle) return true;
      return [e.title, e.venue, e.genre ?? "", e.cities?.name ?? "", e.organisers?.name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [events, q, city, genre]);

  return (
    <>
      <h1>All events</h1>

      <div className="filters card">
        <input
          type="search"
          placeholder="Search events, venues, promoters"
          value={q}
          onChange={(e) => set("q", e.target.value)}
          aria-label="Search events"
        />
        <select value={city} onChange={(e) => set("city", e.target.value)} aria-label="City">
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={genre} onChange={(e) => set("genre", e.target.value)} aria-label="Music">
          <option value="">All music</option>
          {GENRES.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>

      {state === "loading" && <p className="muted">Loading events…</p>}
      {state === "error" && <p className="notice">Events can't be loaded right now.</p>}
      {state === "ready" && <p className="muted small">{shown.length} events</p>}

      <div className="event-grid">
        {shown.map((ev) => (
          <EventCard key={ev.id} ev={ev} />
        ))}
      </div>
      {state === "ready" && shown.length === 0 && (
        <p className="muted">Nothing matches that search. Try another city or style.</p>
      )}
    </>
  );
}
