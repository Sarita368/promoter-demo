import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { brand } from "../brand";
import CityTile from "../components/CityTile";
import EventCard from "../components/EventCard";
import { useCities, useOrganisers, useUpcomingEvents } from "../lib/data";
import { GENRES } from "../lib/genres";
import { isConfigured } from "../lib/supabase";
import { eventPhoto, gradientFor } from "../lib/theme";

export default function Landing() {
  const navigate = useNavigate();
  const { events, state } = useUpcomingEvents();
  const { cities } = useCities();
  const organisers = useOrganisers();
  const [q, setQ] = useState("");
  const [citySlug, setCitySlug] = useState("");

  const featured = events[0];
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) if (e.city_slug) m.set(e.city_slug, (m.get(e.city_slug) ?? 0) + 1);
    return m;
  }, [events]);

  function search(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (citySlug) params.set("city", citySlug);
    navigate(`/events?${params.toString()}`);
  }

  const homeCities = cities.slice(0, 5);

  return (
    <>
      <section className="hero hero-market">
        <div className="hero-copy">
          <p className="eyebrow">{brand.city} and beyond</p>
          <h1>Your next night out starts here</h1>
          <p className="lead">{brand.tagline}</p>

          <form className="search-bar" onSubmit={search} role="search">
            <input
              type="search"
              placeholder="Search events, artists, venues"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search events"
            />
            <select value={citySlug} onChange={(e) => setCitySlug(e.target.value)} aria-label="City">
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <button className="btn" type="submit">
              Search
            </button>
          </form>

          <Link to="/signup" className="btn btn-outline">
            {brand.copy.heroButton}
          </Link>
        </div>

        {featured && (
          <Link
            to={`/event/${featured.id}`}
            className="hero-feature"
            style={eventPhoto(featured) ? undefined : { background: gradientFor(featured.genre ?? featured.title) }}
          >
            {eventPhoto(featured) && <img src={eventPhoto(featured)!} alt="" />}
            <span className="hero-feature-body">
              <span className="eyebrow">Next up</span>
              <strong>{featured.title}</strong>
              <span>
                {featured.venue}
                {featured.cities ? ` · ${featured.cities.name}` : ""}
              </span>
              <span className="btn btn-small">Get tickets</span>
            </span>
          </Link>
        )}
      </section>

      <section aria-labelledby="events-heading">
        <div className="section-head">
          <h2 id="events-heading">Upcoming events</h2>
          <Link to="/events">View all events</Link>
        </div>

        {state === "loading" && <p className="muted">Loading events…</p>}
        {state === "error" && (
          <p className="notice">
            Events can't be loaded right now.
            {!isConfigured && " (The database isn't connected yet: see README step 4.)"}
          </p>
        )}
        {state === "ready" && events.length === 0 && (
          <p className="muted">No upcoming events yet. Join the list to hear first.</p>
        )}

        <div className="event-grid">
          {events.slice(0, 8).map((ev) => (
            <EventCard key={ev.id} ev={ev} />
          ))}
        </div>
      </section>

      {homeCities.length > 0 && (
        <section aria-labelledby="cities-heading">
          <div className="section-head">
            <h2 id="cities-heading">Explore by city</h2>
            <Link to="/cities">View all cities</Link>
          </div>
          <div className="city-grid">
            {homeCities.map((c, i) => (
              <CityTile
                key={c.slug}
                city={c}
                className={i === 0 ? "city-wide" : ""}
                count={counts.get(c.slug) ?? 0}
              />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="music-heading">
        <h2 id="music-heading">Browse by music</h2>
        <div className="chips">
          {GENRES.map((g) => (
            <Link key={g} to={`/events?genre=${encodeURIComponent(g)}`} className="chip">
              {g}
            </Link>
          ))}
        </div>
      </section>

      {organisers.length > 0 && (
        <section aria-labelledby="orgs-heading">
          <h2 id="orgs-heading">Promoters on the platform</h2>
          <div className="org-grid">
            {organisers.map((o) => (
              <Link key={o.id} to={`/organiser/${o.slug}`} className="card org-card">
                <span className="org-mark" style={{ background: gradientFor(o.name) }}>
                  {o.name.slice(0, 2).toUpperCase()}
                </span>
                <strong>{o.name}</strong>
                {o.description && <span className="muted small">{o.description}</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="cta-band">
        <h2>Never miss a night</h2>
        <p className="muted">
          Get first access to tickets, guestlist and secret locations, matched to the music you like.
        </p>
        <Link to="/signup" className="btn">
          {brand.copy.formButton}
        </Link>
      </section>
    </>
  );
}
