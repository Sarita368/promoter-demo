import { Link, useParams } from "react-router-dom";
import EventCard from "../components/EventCard";
import { useCities, useUpcomingEvents } from "../lib/data";
import { cityBackground } from "../lib/theme";

export default function City() {
  const { slug = "" } = useParams();
  const { cities, loading } = useCities();
  const { events, state } = useUpcomingEvents();

  const city = cities.find((c) => c.slug === slug);
  const here = events.filter((e) => e.city_slug === slug);

  if (!loading && !city) {
    return (
      <p className="notice">
        We couldn't find that city. <Link to="/cities">See all cities</Link>
      </p>
    );
  }

  return (
    <>
      <p>
        <Link to="/cities">← All cities</Link>
      </p>
      <div className="page-banner city-banner" style={{ background: cityBackground(slug, city?.name ?? slug) }}>
        <h1>{city?.name ?? "…"}</h1>
        <p>{city?.country}</p>
      </div>

      {state === "loading" && <p className="muted">Loading events…</p>}
      {state === "ready" && here.length === 0 && (
        <div className="card">
          <p>No events listed in {city?.name} yet.</p>
          <Link to="/signup" className="btn btn-small">
            Tell me when something's announced
          </Link>
        </div>
      )}
      <div className="event-grid">
        {here.map((ev) => (
          <EventCard key={ev.id} ev={ev} />
        ))}
      </div>
    </>
  );
}
