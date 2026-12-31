import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { GENRES } from "../../lib/genres";
import { fmtDateTime, fromLocalInput, toLocalInput } from "../../lib/format";
import type { EventRow } from "../../lib/types";

type Draft = {
  id: string | null;
  title: string;
  when: string; // datetime-local value
  venue: string;
  genre: string;
  description: string;
  capacity: string;
  is_published: boolean;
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
});

export default function Events() {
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

    const row = {
      title,
      venue,
      event_date: fromLocalInput(draft.when),
      genre: draft.genre || null,
      description: draft.description.trim() || null,
      capacity: cap,
      is_published: draft.is_published,
    };

    setBusy(true);
    const { error: err } = draft.id
      ? await supabase.from("events").update(row).eq("id", draft.id)
      : await supabase.from("events").insert(row);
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
                {ev.capacity ? ` · capacity ${ev.capacity}` : ""}
              </p>
              <p className="muted small">{ev.is_published ? "Published" : "Draft (not public)"}</p>
            </div>
            <div className="event-actions">
              <Link to={`/admin/events/${ev.id}`} className="btn btn-small">
                Guest list
              </Link>
              <div className="row-actions">
                <button className="btn btn-outline btn-small" onClick={() => setDraft(fromRow(ev))}>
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
