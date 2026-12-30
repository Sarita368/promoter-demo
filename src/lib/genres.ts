/**
 * Music genres people can pick. These exact strings are also enforced in the
 * database function submit_signup() (supabase/migrations/0001_schema.sql).
 * If you change this list, change the SQL list too.
 */
export const GENRES = [
  "House",
  "Techno",
  "Drum & Bass",
  "Jungle",
  "UK Garage",
  "Afrobeats",
  "Hip-Hop / R&B",
  "Jazz / Soul",
] as const;

export type Genre = (typeof GENRES)[number];
