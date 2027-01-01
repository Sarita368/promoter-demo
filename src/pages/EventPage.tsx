import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { brand } from "../brand";
import { money } from "../lib/data";
import { fmtDateTime } from "../lib/format";
import { supabase } from "../lib/supabase";
import { eventPhoto, gradientFor } from "../lib/theme";
import type { EventRow, Organiser, TicketType } from "../lib/types";

type FullEvent = EventRow & {
  cities: { name: string; slug: string } | null;
  organisers: Pick<Organiser, "name" | "slug" | "description"> | null;
  ticket_types: TicketType[];
};

export default function EventPage() {
  const { id = "" } = useParams();
  const [ev, setEv] = useState<FullEvent | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "ready">("loading");
  const [demoNote, setDemoNote] = useState(false);

  useEffect(() => {
    setState("loading");
    supabase
      .from("events")
      .select(
        "*, cities(name,slug), organisers(name,slug,description), ticket_types(id,name,price_pence,quantity,sort_order)"
      )
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) return setState("missing");
        const full = data as unknown as FullEvent;
        full.ticket_types = [...(full.ticket_types ?? [])].sort((a, b) => a.sort_order - b.sort_order);
        setEv(full);
        setState("ready");
      });
  }, [id]);

  if (state === "loading") return <p className="muted">Loading…</p>;
  if (state === "missing" || !ev)
    return (
      <p className="notice">
        We couldn't find that event. <Link to="/events">Browse all events</Link>
      </p>
    );

  return (
    <>
      <p>
        <Link to="/events">← All events</Link>
      </p>

      <div
        className="event-hero"
        style={eventPhoto(ev) ? undefined : { background: gradientFor(ev.genre ?? ev.title) }}
      >
        {eventPhoto(ev) && <img src={eventPhoto(ev)!} alt="" />}
        <div className="event-hero-body">
          {ev.genre && <span className="tag tag-on-img">{ev.genre}</span>}
          <h1>{ev.title}</h1>
          <p>
            {fmtDateTime(ev.event_date)} · {ev.venue}
            {ev.cities ? `, ${ev.cities.name}` : ""}
          </p>
        </div>
      </div>

      <div className="event-layout">
        <div>
          <h2>About this event</h2>
          <p>{ev.description ?? "More details coming soon."}</p>

          {ev.organisers && (
            <>
              <h2>Promoter</h2>
              <Link to={`/organiser/${ev.organisers.slug}`} className="card org-card">
                <span className="org-mark" style={{ background: gradientFor(ev.organisers.name) }}>
                  {ev.organisers.name.slice(0, 2).toUpperCase()}
                </span>
                <strong>{ev.organisers.name}</strong>
                {ev.organisers.description && (
                  <span className="muted small">{ev.organisers.description}</span>
                )}
              </Link>
            </>
          )}
        </div>

        <aside className="ticket-panel card" aria-label="Tickets">
          <h2>Tickets</h2>
          {ev.ticket_types.length === 0 && <p className="muted">Tickets aren't on sale yet.</p>}
          <ul className="ticket-list">
            {ev.ticket_types.map((t) => (
              <li key={t.id}>
                <span>{t.name}</span>
                <strong>{money(t.price_pence)}</strong>
              </li>
            ))}
          </ul>

          <button
            className="btn"
            type="button"
            disabled={ev.ticket_types.length === 0}
            onClick={() => setDemoNote(true)}
          >
            Get tickets
          </button>

          {demoNote && (
            <p className="notice" role="status">
              {brand.demo.enabled ? `${brand.demo.label}: ` : ""}ticket sales aren't switched on yet. Join
              the guest list below and we'll let you know the moment they are.
            </p>
          )}

          <Link to={`/signup?event=${ev.id}`} className="btn btn-outline">
            {brand.copy.eventButton}
          </Link>
        </aside>
      </div>
    </>
  );
}
