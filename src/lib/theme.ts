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
