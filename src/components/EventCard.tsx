import { Link } from "react-router-dom";
import { fromPrice } from "../lib/data";
import { eventPhoto, gradientFor } from "../lib/theme";
import type { PublicEventFull } from "../lib/types";

export default function EventCard({ ev }: { ev: PublicEventFull }) {
  const d = new Date(ev.event_date);
  const price = fromPrice(ev.ticket_types);

  return (
    <Link to={`/event/${ev.id}`} className="ecard">
      <div
        className="ecard-img"
        style={eventPhoto(ev) ? undefined : { background: gradientFor(ev.genre ?? ev.title) }}
      >
        {eventPhoto(ev) && <img src={eventPhoto(ev)!} alt="" loading="lazy" />}
        <span className="date-badge">
          <b>{d.getDate()}</b>
          {d.toLocaleString("en-GB", { month: "short" })}
        </span>
        {ev.genre && <span className="tag tag-on-img">{ev.genre}</span>}
      </div>
      <div className="ecard-body">
        <h3>{ev.title}</h3>
        <p className="muted small">
          {ev.venue}
          {ev.cities ? ` · ${ev.cities.name}` : ""}
        </p>
        <p className="ecard-meta">
          <span className="muted small">
            {d.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}
          </span>
          <strong>{price ?? "Guest list"}</strong>
        </p>
      </div>
    </Link>
  );
}
