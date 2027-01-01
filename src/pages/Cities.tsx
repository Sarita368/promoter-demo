import { useMemo, useState } from "react";
import CityTile from "../components/CityTile";
import { useCities, useUpcomingEvents } from "../lib/data";

/** Which filter a country sits under. Add new European countries to this list. */
const EUROPE = ["Spain", "Portugal", "Netherlands", "Germany", "France", "Italy", "Greece", "Croatia", "Ireland"];
const regionOf = (country: string) =>
  country === "UK" ? "UK" : EUROPE.includes(country) ? "Europe" : "Worldwide";

export default function Cities() {
  const { cities, loading } = useCities();
  const { events } = useUpcomingEvents();

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) if (e.city_slug) m.set(e.city_slug, (m.get(e.city_slug) ?? 0) + 1);
    return m;
  }, [events]);

  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState("");

  const shown = cities.filter(
    (c) =>
      (region === "All" || regionOf(c.country) === region) &&
      `${c.name} ${c.country}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <>
      <h1>Explore by city</h1>
      <p className="lead">Discover new, exciting events from cities around the UK and beyond.</p>
      {loading && <p className="muted">Loading…</p>}


      <div className="city-filters">
        {["All", "UK", "Europe", "Worldwide"].map((r) => (
          <button
            key={r}
            type="button"
            className={`city-filter ${region === r ? "city-filter-on" : ""}`}
            aria-pressed={region === r}
            onClick={() => setRegion(r)}
          >
            {r}
          </button>
        ))}
        <input
          type="search"
          placeholder="Search cities"
          aria-label="Search cities"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {!loading && shown.length === 0 && <p className="muted">No cities to show.</p>}
      <div className="city-grid city-grid-photos">
        {shown.map((c) => (
          <CityTile key={c.slug} city={c} count={counts.get(c.slug) ?? 0} />
        ))}
      </div>
    </>
  );
}
