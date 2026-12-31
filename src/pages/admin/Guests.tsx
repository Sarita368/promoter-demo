import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { GENRES } from "../../lib/genres";
import { downloadCsv } from "../../lib/csv";
import { fmtDate, todayStamp } from "../../lib/format";
import type { EventRow, Guest } from "../../lib/types";

export default function Guests() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");

  const [q, setQ] = useState("");
  const [genre, setGenre] = useState("");
  const [eventId, setEventId] = useState("");
  const [consent, setConsent] = useState<"" | "yes" | "no">("");

  const [editing, setEditing] = useState<Guest | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const [g, e] = await Promise.all([
      supabase
        .from("guests")
        .select("*, guest_events(event_id, checked_in_at)")
        .order("created_at", { ascending: false }),
      supabase.from("events").select("*").order("event_date", { ascending: false }),
    ]);
    if (g.error || e.error) return setState("error");
    setGuests((g.data ?? []) as Guest[]);
    setEvents((e.data ?? []) as EventRow[]);
    setState("ready");
  }

  useEffect(() => {
    load();
  }, []);

  const eventTitle = useMemo(() => new Map(events.map((e) => [e.id, e.title])), [events]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return guests.filter((g) => {
      if (needle && !g.name.toLowerCase().includes(needle) && !g.email.toLowerCase().includes(needle))
        return false;
      if (genre && !g.genres.includes(genre)) return false;
      if (eventId && !g.guest_events.some((l) => l.event_id === eventId)) return false;
      if (consent === "yes" && !g.marketing_consent) return false;
      if (consent === "no" && g.marketing_consent) return false;
      return true;
    });
  }, [guests, q, genre, eventId, consent]);

  async function remove(g: Guest) {
    const ok = window.confirm(
      `Delete ${g.name}? This also removes them from every guest list and can't be undone.`
    );
    if (!ok) return;
    const { error } = await supabase.from("guests").delete().eq("id", g.id);
    if (error) return setMessage("Couldn't delete that guest.");
    setGuests((prev) => prev.filter((x) => x.id !== g.id));
    setMessage(`Deleted ${g.name}.`);
  }

  function exportCsv() {
    const rows = [
      ["Name", "Email", "Genres", "Marketing consent", "Consent date", "Signed up", "Events"],
      ...filtered.map((g) => [
        g.name,
        g.email,
        g.genres.join("; "),
        g.marketing_consent ? "Yes" : "No",
        g.consent_at ? fmtDate(g.consent_at) : "",
        fmtDate(g.created_at),
        g.guest_events.map((l) => eventTitle.get(l.event_id) ?? "").join("; "),
      ]),
    ];
    downloadCsv(`guests-${todayStamp()}.csv`, rows);
  }

  if (state === "loading") return <p className="muted">Loading…</p>;
  if (state === "error")
    return <p className="notice">Couldn't load guests. Check you're signed in as an admin.</p>;

  return (
    <>
      <div className="page-head">
        <h1>Guests</h1>
        <button className="btn btn-outline btn-small" onClick={exportCsv} disabled={!filtered.length}>
          Export CSV ({filtered.length})
        </button>
      </div>

      <div className="filters card">
        <input
          type="search"
          placeholder="Search name or email"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search guests"
        />
        <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filter by genre">
          <option value="">All genres</option>
          {GENRES.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <select value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="Filter by event">
          <option value="">All events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
        <select
          value={consent}
          onChange={(e) => setConsent(e.target.value as "" | "yes" | "no")}
          aria-label="Filter by marketing consent"
        >
          <option value="">Any consent</option>
          <option value="yes">Agreed to marketing</option>
          <option value="no">Not agreed</option>
        </select>
      </div>

      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}

      <p className="muted small">
        Showing {filtered.length} of {guests.length}
      </p>

      <ul className="rows">
        {filtered.map((g) => (
          <li key={g.id} className="card row">
            <div className="row-main">
              <strong>{g.name}</strong>
              <span className="muted">{g.email}</span>
              <div className="tags">
                {g.genres.map((x) => (
                  <span key={x} className="tag">
                    {x}
                  </span>
                ))}
              </div>
              <span className="muted small">
                Joined {fmtDate(g.created_at)} ·{" "}
                {g.marketing_consent ? "marketing OK" : "no marketing consent"}
                {g.guest_events.length > 0 &&
                  ` · ${g.guest_events.map((l) => eventTitle.get(l.event_id) ?? "event").join(", ")}`}
              </span>
            </div>
            <div className="row-actions">
              <button className="btn btn-outline btn-small" onClick={() => setEditing(g)}>
                Edit
              </button>
              <button className="btn btn-danger btn-small" onClick={() => remove(g)}>
                Delete
              </button>
            </div>
          </li>
        ))}
        {filtered.length === 0 && <p className="muted">No guests match those filters.</p>}
      </ul>

      {editing && (
        <GuestEditor
          guest={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setGuests((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
            setEditing(null);
            setMessage(`Saved ${updated.name}.`);
          }}
        />
      )}
    </>
  );
}

function GuestEditor({
  guest,
  onClose,
  onSaved,
}: {
  guest: Guest;
  onClose: () => void;
  onSaved: (g: Pick<Guest, "id" | "name" | "email" | "genres" | "marketing_consent">) => void;
}) {
  const [name, setName] = useState(guest.name);
  const [email, setEmail] = useState(guest.email);
  const [genres, setGenres] = useState<string[]>(guest.genres);
  const [consent, setConsent] = useState(guest.marketing_consent);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggle(g: string) {
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) return setError("Name can't be empty.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) return setError("That email doesn't look right.");
    if (genres.length === 0) return setError("Pick at least one genre.");

    setBusy(true);
    const update = { name: cleanName, email: cleanEmail, genres, marketing_consent: consent };
    const { error: err } = await supabase.from("guests").update(update).eq("id", guest.id);
    setBusy(false);
    if (err) {
      return setError(
        err.code === "23505" ? "Another guest already has that email." : "Couldn't save the changes."
      );
    }
    onSaved({ id: guest.id, ...update });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Edit ${guest.name}`}>
      <form className="modal card form" onSubmit={save}>
        <h2>Edit guest</h2>
        <label className="field">
          <span>Name</span>
          <input type="text" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <fieldset className="field">
          <legend>Genres</legend>
          <div className="chips">
            {GENRES.map((g) => (
              <label key={g} className={`chip ${genres.includes(g) ? "chip-on" : ""}`}>
                <input type="checkbox" checked={genres.includes(g)} onChange={() => toggle(g)} />
                {g}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="consent">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Agreed to marketing messages (untick if they've withdrawn consent)</span>
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
