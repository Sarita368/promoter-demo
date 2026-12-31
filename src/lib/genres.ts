/**
 * Music genres people can pick (from Paul's brief). These exact strings are also
 * enforced in the database function submit_signup()
 * (supabase/migrations/0002_paul_notes.sql). If you change this list, change the
 * allowed_genres list in the SQL too.
 */
export const GENRES = [
  "Afrobeats / Amapiano",
  "House / Tech House",
  "R&B / Hip-Hop",
  "UK Garage / Grime",
  "Drum & Bass",
  "Jazz / Soul / Neo-Soul",
  "Techno",
  "Other",
] as const;

export type Genre = (typeof GENRES)[number];

export const CITIES = ["London", "Other"] as const;
