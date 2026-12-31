import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EventCard from "../components/EventCard";
import { EVENT_SELECT } from "../lib/data";
import { supabase } from "../lib/supabase";
import { gradientFor } from "../lib/theme";
import type { Organiser as OrganiserRow, PublicEventFull } from "../lib/types";

export default function Organiser() {
  const { slug = "" } = useParams();
  const [org, setOrg] = useState<OrganiserRow | null>(null);
  const [events, setEvents] = useState<PublicEventFull[]>([]);
  const [state, setState] = useState<"loading" | "missing" | "ready">("loading");

  useEffect(() => {
    setState("loading");
    supabase
      .from("organisers")
      .select("id,slug,name,description")
      .eq("slug", slug)
      .maybeSingle()
      .then(async ({ data }) => {
        if (!data) return setState("missing");
        const o = data as OrganiserRow;
        setOrg(o);
        const { data: evs } = await supabase
          .from("events")
          .select(EVENT_SELECT)
          .eq("organiser_id", o.id)
          .gte("event_date", new Date().toISOString())
          .order("event_date", { ascending: true });
        setEvents((evs ?? []) as unknown as PublicEventFull[]);
        setState("ready");
      });
  }, [slug]);

  if (state === "loading") return <p className="muted">Loading…</p>;
  if (state === "missing" || !org)
    return (
      <p className="notice">
        We couldn't find that promoter. <Link to="/events">Browse all events</Link>
      </p>
    );

  return (
    <>
      <div className="page-banner" style={{ background: gradientFor(org.name) }}>
        <h1>{org.name}</h1>
        {org.description && <p>{org.description}</p>}
      </div>

      <h2>Upcoming events</h2>
      {events.length === 0 && <p className="muted">No upcoming events from this promoter yet.</p>}
      <div className="event-grid">
        {events.map((ev) => (
          <EventCard key={ev.id} ev={ev} />
        ))}
      </div>
    </>
  );
}
