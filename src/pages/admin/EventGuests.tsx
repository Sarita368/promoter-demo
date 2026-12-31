import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { downloadCsv } from "../../lib/csv";
import { fmtDateTime, fmtTime, todayStamp } from "../../lib/format";
import type { EventRow } from "../../lib/types";

type Entry = {
  guest_id: string;
  checked_in_at: string | null;
  guests: { id: string; name: string; email: string; genres: string[] };
};
type GuestLite = { id: string; name: string; email: string };

export default function EventGuests() {
  const { id = "" } = useParams();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [allGuests, setAllGuests] = useState<GuestLite[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "waiting" | "arrived">("all");
  const [addQ, setAddQ] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const [ev, en, gu] = await Promise.all([
      supabase.from("events").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("guest_events")
        .select("guest_id, checked_in_at, guests(id, name, email, genres)")
        .eq("event_id", id),
      supabase.from("guests").select("id, name, email").order("name"),
    ]);
    if (ev.error || en.error || gu.error || !ev.data) return setState("error");
    setEvent(ev.data as EventRow);
    setEntries((en.data ?? []) as unknown as Entry[]);
    setAllGuests((gu.data ?? []) as GuestLite[]);
    setState("ready");
  }

  useEffect(() => {
    load();
  }, [id]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return entries
      .filter((e) => {
        if (show === "waiting" && e.checked_in_at) return false;
        if (show === "arrived" && !e.checked_in_at) return false;
        if (!needle) return true;
        return (
          e.guests.name.toLowerCase().includes(needle) || e.guests.email.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => a.guests.name.localeCompare(b.guests.name));
  }, [entries, q, show]);

  const arrived = entries.filter((e) => e.checked_in_at).length;

  const suggestions = useMemo(() => {
    const needle = addQ.trim().toLowerCase();
    if (needle.length < 2) return [];
    const onList = new Set(entries.map((e) => e.guest_id));
    return allGuests
      .filter(
        (g) =>
          !onList.has(g.id) &&
          (g.name.toLowerCase().includes(needle) || g.email.toLowerCase().includes(needle))
      )
      .slice(0, 5);
  }, [addQ, allGuests, entries]);

  async function toggleCheckIn(e: Entry) {
    const next = e.checked_in_at ? null : new Date().toISOString();
    // Update the screen straight away so the door feels instant, then save
    setEntries((prev) => prev.map((x) => (x.guest_id === e.guest_id ? { ...x, checked_in_at: next } : x)));
    const { error } = await supabase
      .from("guest_events")
      .update({ checked_in_at: next })
      .eq("event_id", id)
      .eq("guest_id", e.guest_id);
    if (error) {
      setEntries((prev) =>
        prev.map((x) => (x.guest_id === e.guest_id ? { ...x, checked_in_at: e.checked_in_at } : x))
      );
      setMessage("Couldn't save that check-in. Check your connection and try again.");
    } else {
      setMessage(null);
    }
  }

  async function addGuest(g: GuestLite) {
    const { error } = await supabase.from("guest_events").insert({ event_id: id, guest_id: g.id });
    if (error) return setMessage("Couldn't add that guest.");
    setAddQ("");
    setMessage(`Added ${g.name}.`);
    load();
  }

  async function removeEntry(e: Entry) {
    if (!window.confirm(`Take ${e.guests.name} off this guest list?`)) return;
    const { error } = await supabase
      .from("guest_events")
      .delete()
      .eq("event_id", id)
      .eq("guest_id", e.guest_id);
    if (error) return setMessage("Couldn't remove that guest.");
    setEntries((prev) => prev.filter((x) => x.guest_id !== e.guest_id));
  }

  function exportCsv() {
    const rows = [
      ["Name", "Email", "Checked in", "Check-in time"],
      ...[...entries]
        .sort((a, b) => a.guests.name.localeCompare(b.guests.name))
        .map((e) => [
          e.guests.name,
          e.guests.email,
          e.checked_in_at ? "Yes" : "No",
          e.checked_in_at ? fmtTime(e.checked_in_at) : "",
        ]),
    ];
    downloadCsv(`guestlist-${(event?.title ?? "event").replace(/[^a-z0-9]+/gi, "-")}-${todayStamp()}.csv`, rows);
  }

  if (state === "loading") return <p className="muted">Loading…</p>;
  if (state === "error" || !event)
    return (
      <p className="notice">
        Couldn't load that event. <Link to="/admin/events">Back to events</Link>
      </p>
    );

  return (
    <>
      <p>
        <Link to="/admin/events">← All events</Link>
      </p>
      <div className="page-head">
        <div>
          <h1>{event.title}</h1>
          <p className="muted">
            {fmtDateTime(event.event_date)} · {event.venue}
          </p>
        </div>
        <button className="btn btn-outline btn-small" onClick={exportCsv} disabled={!entries.length}>
          Export CSV
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-num">
            {arrived}
            <small> / {entries.length}</small>
          </span>
          <span className="muted">Arrived / on list</span>
        </div>
        {event.capacity && (
          <div className="stat">
            <span className="stat-num">{Math.max(event.capacity - arrived, 0)}</span>
            <span className="muted">Spaces left (capacity {event.capacity})</span>
          </div>
        )}
      </div>

      <div className="filters card">
        <input
          type="search"
          placeholder="Find a name at the door"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Find a guest"
        />
        <div className="segmented" role="group" aria-label="Show">
          {(["all", "waiting", "arrived"] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={`seg ${show === s ? "seg-on" : ""}`}
              onClick={() => setShow(s)}
            >
              {s === "all" ? "All" : s === "waiting" ? "Not arrived" : "Arrived"}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}

      <ul className="rows">
        {visible.map((e) => (
          <li key={e.guest_id} className={`card row ${e.checked_in_at ? "row-done" : ""}`}>
            <div className="row-main">
              <strong>{e.guests.name}</strong>
              <span className="muted small">{e.guests.email}</span>
              {e.checked_in_at && <span className="small ok">Arrived {fmtTime(e.checked_in_at)}</span>}
            </div>
            <div className="row-actions">
              <button
                className={`btn door-btn ${e.checked_in_at ? "btn-outline" : ""}`}
                onClick={() => toggleCheckIn(e)}
              >
                {e.checked_in_at ? "Undo" : "Check in"}
              </button>
            </div>
          </li>
        ))}
        {visible.length === 0 && <p className="muted">Nobody matches.</p>}
      </ul>

      <h2>Add someone to this list</h2>
      <div className="card">
        <input
          type="search"
          placeholder="Search existing guests by name or email"
          value={addQ}
          onChange={(e) => setAddQ(e.target.value)}
          aria-label="Add a guest to this list"
        />
        <ul className="rows suggest">
          {suggestions.map((g) => (
            <li key={g.id} className="row">
              <div className="row-main">
                <strong>{g.name}</strong>
                <span className="muted small">{g.email}</span>
              </div>
              <button className="btn btn-outline btn-small" onClick={() => addGuest(g)}>
                Add
              </button>
            </li>
          ))}
          {addQ.trim().length >= 2 && suggestions.length === 0 && (
            <p className="muted small">No matching guests who aren't already on this list.</p>
          )}
        </ul>
      </div>

      {entries.length > 0 && (
        <details className="manage">
          <summary>Remove people from this list</summary>
          <ul className="rows">
            {[...entries]
              .sort((a, b) => a.guests.name.localeCompare(b.guests.name))
              .map((e) => (
                <li key={e.guest_id} className="row">
                  <span>{e.guests.name}</span>
                  <button className="btn btn-danger btn-small" onClick={() => removeEntry(e)}>
                    Remove
                  </button>
                </li>
              ))}
          </ul>
        </details>
      )}
    </>
  );
}
