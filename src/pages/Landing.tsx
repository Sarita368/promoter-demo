import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { brand } from "../brand";
import { isConfigured, supabase, type PublicEvent } from "../lib/supabase";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Landing() {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!isConfigured) {
      setState("error");
      return;
    }
    supabase
      .from("events")
      .select("id,title,event_date,venue,genre,description")
      .gte("event_date", new Date().toISOString())
      .order("event_date", { ascending: true })
      .limit(6)
      .then(({ data, error }) => {
        if (error) {
          setState("error");
        } else {
          setEvents(data ?? []);
          setState("ready");
        }
      });
  }, []);

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{brand.city} events</p>
        <h1>{brand.name}</h1>
        <p className="lead">{brand.tagline}</p>
        <Link to="/signup" className="btn">
          {brand.copy.heroButton}
        </Link>
      </section>

      <section aria-labelledby="events-heading">
        <h2 id="events-heading">Upcoming events</h2>

        {state === "loading" && <p className="muted">Loading events…</p>}
        {state === "error" && (
          <p className="notice">
            Events can't be loaded right now.
            {!isConfigured && " (The database isn't connected yet: see README step 3.)"}
          </p>
        )}
        {state === "ready" && events.length === 0 && (
          <p className="muted">No upcoming events yet. Join the list to hear first.</p>
        )}

        <ul className="event-list">
          {events.map((ev) => (
            <li key={ev.id} className="card event-card">
              <div>
                <p className="event-date">{formatDate(ev.event_date)}</p>
                <h3>{ev.title}</h3>
                <p className="muted">{ev.venue}</p>
                {ev.description && <p>{ev.description}</p>}
              </div>
              <div className="event-actions">
                {ev.genre && <span className="tag">{ev.genre}</span>}
                <Link to={`/signup?event=${ev.id}`} className="btn btn-outline btn-small">
                  {brand.copy.eventButton}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
