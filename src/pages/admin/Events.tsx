import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { GENRES } from "../../lib/genres";
import { fmtDateTime, fromLocalInput, toLocalInput } from "../../lib/format";
import { useCities, useOrganisers } from "../../lib/data";
import type { EventRow, TicketType } from "../../lib/types";

type Draft = {
  id: string | null;
  title: string;
  when: string; // datetime-local value
  venue: string;
  genre: string;
  description: string;
  capacity: string;
  is_published: boolean;
  city_slug: string;
  organiser_id: string;
  image_url: string;
  tickets: { name: string; price: string }[];
};

const blank = (): Draft => {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  d.setHours(22, 0, 0, 0);
  return {
    id: null,
    title: "",
    when: toLocalInput(d.toISOString()),
    venue: "",
    genre: "",
    description: "",
    capacity: "",
    is_published: false,
    city_slug: "",
    organiser_id: "",
    image_url: "",
    tickets: [],
  };
};

const fromRow = (e: EventRow): Draft => ({
  id: e.id,
  title: e.title,
  when: toLocalInput(e.event_date),
  venue: e.venue,
  genre: e.genre ?? "",
  description: e.description ?? "",
  capacity: e.capacity ? String(e.capacity) : "",
  is_published: e.is_published,
  city_slug: e.city_slug ?? "",
  organiser_id: e.organiser_id ?? "",
  image_url: e.image_url ?? "",
  tickets: [],
});

export default function Events() {
  const { cities } = useCities();
  const organisers = useOrganisers();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error: err } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: false });
    if (err) return setState("error");
    setEvents((data ?? []) as EventRow[]);
    setState("ready");
  }

  useEffect(() => {
    load();
  }, []);

  async function openEdit(ev: EventRow) {
    const { data } = await supabase
      .from("ticket_types")
      .select("name,price_pence,sort_order")
      .eq("event_id", ev.id)
      .order("sort_order");
    const tickets = ((data ?? []) as Pick<TicketType, "name" | "price_pence">[]).map((t) => ({
      name: t.name,
      price: (t.price_pence / 100).toFixed(2),
    }));
    setDraft({ ...fromRow(ev), tickets });
  }

  function setTicket(i: number, key: "name" | "price", value: string) {
    setDraft((d) => (d ? { ...d, tickets: d.tickets.map((t, n) => (n === i ? { ...t, [key]: value } : t)) } : d));
  }

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setError(null);
    const title = draft.title.trim();
    const venue = draft.venue.trim();
    if (!title) return setError("Give the event a title.");
    if (!venue) return setError("Add a venue.");
    if (!draft.when) return setError("Pick a date and time.");
    const cap = draft.capacity.trim() ? Number(draft.capacity) : null;
    if (cap !== null && (!Number.isInteger(cap) || cap <= 0)) return setError("Capacity must be a whole number above 0.");

    if (draft.image_url.trim() && !/^https:\/\//.test(draft.image_url.trim()))
      return setError("The image link must start with https://");
    const tickets: { name: string; price_pence: number; sort_order: number }[] = [];
    for (const [i, t] of draft.tickets.entries()) {
      if (!t.name.trim() && !t.price.trim()) continue;
      const price = Number(t.price);
      if (!t.name.trim() || !Number.isFinite(price) || price < 0)
        return setError("Each ticket needs a name and a price (0 for free).");
      tickets.push({ name: t.name.trim(), price_pence: Math.round(price * 100), sort_order: i });
    }

    const row = {
      title,
      venue,
      event_date: fromLocalInput(draft.when),
      genre: draft.genre || null,
      description: draft.description.trim() || null,
      capacity: cap,
      is_published: draft.is_published,
      city_slug: draft.city_slug || null,
      organiser_id: draft.organiser_id || null,
      image_url: draft.image_url.trim() || null,
    };

    setBusy(true);
    let eventId = draft.id;
    let err;
    if (eventId) {
      ({ error: err } = await supabase.from("events").update(row).eq("id", eventId));
    } else {
      const res = await supabase.from("events").insert(row).select("id").single();
      err = res.error;
      eventId = res.data?.id ?? null;
    }
    if (!err && eventId) {
      // Replace the ticket list with what is on screen
      ({ error: err } = await supabase.from("ticket_types").delete().eq("event_id", eventId));
      if (!err && tickets.length > 0) {
        ({ error: err } = await supabase
          .from("ticket_types")
          .insert(tickets.map((t) => ({ ...t, event_id: eventId }))));
      }
    }
    setBusy(false);
    if (err) return setError("Couldn't save the event.");
    setDraft(null);
    load();
  }

  async function remove(ev: EventRow) {
    const ok = window.confirm(
      `Delete "${ev.title}"? Its guest list entries are removed too (the guests themselves stay).`
    );
    if (!ok) return;
    const { error: err } = await supabase.from("events").delete().eq("id", ev.id);
    if (err) return setError("Couldn't delete that event.");
    load();
  }

  if (state === "loading") return <p className="muted">Loading…</p>;
  if (state === "error") return <p className="notice">Couldn't load events. Check you're signed in as an admin.</p>;

  return (
    <>
      <div className="page-head">
        <h1>Events</h1>
        <button className="btn btn-small" onClick={() => setDraft(blank())}>
          New event
        </button>
      </div>

      {draft && (
        <form onSubmit={save} className="card form" aria-label={draft.id ? "Edit event" : "New event"}>
          <h2>{draft.id ? "Edit event" : "New event"}</h2>
          <label className="field">
            <span>Title</span>
            <input type="text" value={draft.title} maxLength={120} onChange={(e) => set("title", e.target.value)} />
          </label>
          <label className="field">
            <span>Date and time</span>
            <input
              type="datetime-local"
              value={draft.when}
              onChange={(e) => set("when", e.target.value)}
              className="input-like"
            />
          </label>
          <label className="field">
            <span>Venue</span>
            <input type="text" value={draft.venue} maxLength={120} onChange={(e) => set("venue", e.target.value)} />
          </label>
          <label className="field">
            <span>Main genre</span>
            <select value={draft.genre} onChange={(e) => set("genre", e.target.value)}>
              <option value="">None</option>
              {GENRES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>City</span>
            <select value={draft.city_slug} onChange={(e) => set("city_slug", e.target.value)}>
              <option value="">None</option>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Promoter / brand</span>
            <select value={draft.organiser_id} onChange={(e) => set("organiser_id", e.target.value)}>
              <option value="">None</option>
              {organisers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Image link (optional, https only)</span>
            <input
              type="url"
              value={draft.image_url}
              maxLength={500}
              placeholder="Leave empty for a colour banner"
              onChange={(e) => set("image_url", e.target.value)}
            />
          </label>
          <fieldset className="field">
            <legend>Tickets (display only for now, price in £)</legend>
            {draft.tickets.map((t, i) => (
              <div key={i} className="ticket-row">
                <input
                  type="text"
                  placeholder="e.g. Early Bird"
                  value={t.name}
                  maxLength={60}
                  onChange={(e) => setTicket(i, "name", e.target.value)}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="15.00"
                  value={t.price}
                  onChange={(e) => setTicket(i, "price", e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  onClick={() => set("tickets", draft.tickets.filter((_, n) => n !== i))}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={() => set("tickets", [...draft.tickets, { name: "", price: "" }])}
            >
              Add ticket type
            </button>
          </fieldset>
          <label className="field">
            <span>Description</span>
            <textarea
              value={draft.description}
              maxLength={1000}
              rows={3}
              onChange={(e) => set("description", e.target.value)}
            />
          </label>
          <label className="field">
            <span>Capacity (optional)</span>
            <input
              type="text"
              inputMode="numeric"
              value={draft.capacity}
              onChange={(e) => set("capacity", e.target.value)}
            />
          </label>
          <label className="consent">
            <input
              type="checkbox"
              checked={draft.is_published}
              onChange={(e) => set("is_published", e.target.checked)}
            />
            <span>Published (shows on the public landing page)</span>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Saving…" : "Save event"}
            </button>
          </div>
        </form>
      )}

      {!draft && error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <ul className="event-list">
        {events.map((ev) => (
          <li key={ev.id} className="card event-card">
            <div>
              <p className="event-date">{fmtDateTime(ev.event_date)}</p>
              <h3>{ev.title}</h3>
              <p className="muted">
                {ev.venue}
                {ev.city_slug ? ` · ${cities.find((c) => c.slug === ev.city_slug)?.name ?? ""}` : ""}
                {ev.capacity ? ` · capacity ${ev.capacity}` : ""}
              </p>
              <p className="muted small">{ev.is_published ? "Published" : "Draft (not public)"}</p>
            </div>
            <div className="event-actions">
              <Link to={`/admin/events/${ev.id}`} className="btn btn-small">
                Guest list
              </Link>
              <div className="row-actions">
                <button className="btn btn-outline btn-small" onClick={() => openEdit(ev)}>
                  Edit
                </button>
                <button className="btn btn-danger btn-small" onClick={() => remove(ev)}>
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
        {events.length === 0 && <p className="muted">No events yet. Click "New event".</p>}
      </ul>
    </>
  );
}
