import { Link } from "react-router-dom";
import { gradientFor } from "../lib/theme";
import type { City } from "../lib/types";

export default function CityTile({
  city,
  className = "",
  count,
}: {
  city: City;
  className?: string;
  count?: number;
}) {
  return (
    <Link
      to={`/city/${city.slug}`}
      className={`city-tile ${className}`}
      style={{ background: gradientFor(city.name) }}
    >
      <span className="city-name">{city.name}</span>
      {count !== undefined && (
        <span className="city-count">
          {count} {count === 1 ? "event" : "events"}
        </span>
      )}
    </Link>
  );
}
