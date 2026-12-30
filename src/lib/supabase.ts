import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && anonKey);

// The anon key is public by design. What it can do is decided by the database's
// row-level security rules, not by hiding the key. Never use the service_role key here.
export const supabase = createClient(
  url ?? "http://localhost:54321",
  anonKey ?? "missing-anon-key"
);

export type PublicEvent = {
  id: string;
  title: string;
  event_date: string;
  venue: string;
  genre: string | null;
  description: string | null;
};
