import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, Pie, Ring } from "../../components/DashWidgets";
import { supabase } from "../../lib/supabase";
import { fmtDateTime } from "../../lib/format";
import type { EventRow } from "../../lib/types";

type GuestLite = {
  id: string;
  genres: string[];
  city: string;
  created_at: string;
  email_consent: boolean;
  sms_consent: boolean;
  whatsapp_consent: boolean;
};
type Link_ = { event_id: string; checked_in_at: string | null };

export default function Dashboard() {
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [guests, setGuests] = useState<GuestLite[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [links, setLinks] = useState<Link_[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from("guests").select("id,city,genres,created_at,email_consent,sms_consent,whatsapp_consent"),
      supabase.from("events").select("*").order("event_date", { ascending: false }),
      supabase.from("guest_events").select("event_id,checked_in_at"),
    ]).then(([g, e, l]) => {
      if (g.error || e.error || l.error) return setState("error");
      setGuests((g.data ?? []) as GuestLite[]);
      setEvents((e.data ?? []) as EventRow[]);
      setLinks((l.data ?? []) as Link_[]);
      setState("ready");
    });
  }, []);

  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const genreCounts = new Map<string, number>();
    for (const g of guests) for (const x of g.genres) genreCounts.set(x, (genreCounts.get(x) ?? 0) + 1);
    const genres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]);
    const cityCounts = new Map<string, number>();
    for (const g of guests) cityCounts.set(g.city, (cityCounts.get(g.city) ?? 0) + 1);
    return {
      cities: [...cityCounts.entries()].sort((a, b) => b[1] - a[1]),
      total: guests.length,
      lastWeek: guests.filter((g) => new Date(g.created_at).getTime() >= weekAgo).length,
      email: guests.filter((g) => g.email_consent).length,
      sms: guests.filter((g) => g.sms_consent).length,
      whatsapp: guests.filter((g) => g.whatsapp_consent).length,
      listed: links.length,
      arrived: links.filter((l) => l.checked_in_at).length,
      genres,
      maxGenre: genres[0]?.[1] ?? 1,
    };
  }, [guests, links]);

  if (state === "loading") return <p className="muted">Loading…</p>;
  if (state === "error")
    return <p className="notice">Couldn't load the numbers. Check you're signed in as an admin.</p>;

  const perEvent = events.map((ev) => {
    const mine = links.filter((l) => l.event_id === ev.id);
    return { ev, listed: mine.length, arrived: mine.filter((l) => l.checked_in_at).length };
  });

  // events are newest first, so the last future one is the soonest
  const next = events.filter((e) => new Date(e.event_date).getTime() > Date.now()).pop();

  return (
    <div className="dash">
      <aside className="dash-side dash-left">
        <Clock next={next} />
        <Calendar events={events} />
      </aside>

      <div className="dash-main">
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-num">{stats.total}</span>
          <span className="muted">Total sign-ups</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.lastWeek}</span>
          <span className="muted">Last 7 days</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.email}</span>
          <span className="muted">OK to email</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.sms}</span>
          <span className="muted">OK to SMS</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.whatsapp}</span>
          <span className="muted">OK to WhatsApp</span>
        </div>
        <div className="stat">
          <span className="stat-num">
            {stats.arrived}
            <small> / {stats.listed}</small>
          </span>
          <span className="muted">Arrived / on lists</span>
        </div>
      </div>

      <h2>Popular genres</h2>
      <div className="card">
        {stats.genres.length === 0 && <p className="muted">No sign-ups yet.</p>}
        {stats.genres.map(([name, count]) => (
          <div className="bar-row" key={name}>
            <span className="bar-label">{name}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(count / stats.maxGenre) * 100}%` }} />
            </span>
            <span className="bar-count">{count}</span>
          </div>
        ))}
      </div>

      <h2>Attendance by event</h2>
      <ul className="event-list">
        {perEvent.map(({ ev, listed, arrived }) => (
          <li key={ev.id} className="card event-card">
            <div>
              <p className="event-date">{fmtDateTime(ev.event_date)}</p>
              <h3>{ev.title}</h3>
              <p className="muted">
                {ev.venue}
                {!ev.is_published && " · not published"}
              </p>
            </div>
            <div className="event-actions">
              <Ring value={arrived} of={listed} size={64} />
              <strong>
                {arrived} arrived / {listed} listed
                {ev.capacity ? ` · capacity ${ev.capacity}` : ""}
              </strong>
              <Link to={`/admin/events/${ev.id}`} className="btn btn-outline btn-small">
                Open guest list
              </Link>
            </div>
          </li>
        ))}
        {perEvent.length === 0 && <p className="muted">No events yet.</p>}
      </ul>
      </div>

      <aside className="dash-side dash-right">
        <div className="card dash-centre">
          <strong>Overall arrivals</strong>
          <Ring value={stats.arrived} of={stats.listed} />
          <p className="muted small">
            {stats.arrived} of {stats.listed} on guest lists
          </p>
        </div>
        <Pie title="Sign-ups by city" data={stats.cities} />
      </aside>
    </div>
  );
}
