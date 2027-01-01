/**
 * Until real event photos are uploaded, each event / city gets its own colour
 * wash, picked from its name so it is always the same one.
 */
export function gradientFor(seed: string): string {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h} 65% 38%), hsl(${(h + 55) % 360} 70% 14%))`;
}

/** City photo from public/tiles, with the colour wash behind it in case there is none */
export function cityBackground(slug: string, name: string): string {
  return `url(/tiles/${slug}.jpg) center / cover, ${gradientFor(name)}`;
}

/** Local demo photos in public/event-tiles, matched by event title */
const EVENT_PHOTOS: Record<string, string> = {
  "Midnight Warehouse": "midnight-warehouse",
  "Low End Theory Night": "low-end-theory-night",
  "Sunday Soul Session": "sunday-soul-session",
  "Autumn Closer (past)": "autumn-closer",
  "Afro Nights: Summer Edit": "afro-nights",
  "Bassline Sessions": "bassline-sessions",
  "Arena Night Out": "arena-night-out",
  "Leeds Jungle Takeover": "leeds-jungle-takeover",
  "Docklands Techno": "docklands-techno",
  "Sunset Terrace Opening": "sunset-terrace-opening",
  "Canal Side Jazz": "canal-side-jazz",
  "Berlin Warehouse Weekender": "berlin-warehouse-weekender",
  "Algarve Sunset Sessions": "algarve-sunset-sessions",
  "Pattaya Beach Party": "pattaya-beach-party",
  "Lovers Rock": "lovers-rock",
  "Underground Secrets": "underground-secrets",
};

export function eventPhoto(ev: { title: string; image_url: string | null }): string | null {
  if (ev.image_url) return ev.image_url;
  const file = EVENT_PHOTOS[ev.title];
  return file ? `/event-tiles/${file}.jpg` : null;
}
