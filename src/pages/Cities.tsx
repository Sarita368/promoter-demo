import { useMemo } from "react";
import CityTile from "../components/CityTile";
import { useCities, useUpcomingEvents } from "../lib/data";

export default function Cities() {
  const { cities, loading } = useCities();
  const { events } = useUpcomingEvents();

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) if (e.city_slug) m.set(e.city_slug, (m.get(e.city_slug) ?? 0) + 1);
    return m;
  }, [events]);

  const uk = cities.filter((c) => c.country === "UK");
  const europe = cities.filter((c) => c.country !== "UK");

  return (
    <>
      <h1>Explore by city</h1>
      <p className="lead">Discover new, exciting events from cities around the country and Europe.</p>
      {loading && <p className="muted">Loading…</p>}

      {uk.length > 0 && <h2>United Kingdom</h2>}
      <div className="city-grid city-grid-even">
        {uk.map((c) => (
          <CityTile key={c.slug} city={c} count={counts.get(c.slug) ?? 0} />
        ))}
      </div>

      {europe.length > 0 && <h2>Europe</h2>}
      <div className="city-grid city-grid-even">
        {europe.map((c) => (
          <CityTile key={c.slug} city={c} count={counts.get(c.slug) ?? 0} />
        ))}
      </div>
    </>
  );
}
