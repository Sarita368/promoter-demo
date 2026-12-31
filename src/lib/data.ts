import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { City, Organiser, PublicEventFull } from "./types";

/** What we ask the database for when showing events on the public site */
export const EVENT_SELECT = "*, cities(name,slug), organisers(name,slug), ticket_types(price_pence)";

let cityCache: City[] | null = null;

/** The list of cities (loaded once, then remembered while the page is open) */
export function useCities() {
  const [cities, setCities] = useState<City[]>(cityCache ?? []);
  const [loading, setLoading] = useState(!cityCache);

  useEffect(() => {
    if (cityCache) return;
    supabase
      .from("cities")
      .select("slug,name,country,sort_order")
      .eq("is_active", true)
      .order("sort_order")
      .then(({ data }) => {
        cityCache = (data ?? []) as City[];
        setCities(cityCache);
        setLoading(false);
      });
  }, []);

  return { cities, loading };
}

/** Upcoming published events, soonest first (RLS already hides unpublished ones) */
export function useUpcomingEvents() {
  const [events, setEvents] = useState<PublicEventFull[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");

  useEffect(() => {
    supabase
      .from("events")
      .select(EVENT_SELECT)
      .gte("event_date", new Date().toISOString())
      .order("event_date", { ascending: true })
      .then(({ data, error }) => {
        if (error) return setState("error");
        setEvents((data ?? []) as unknown as PublicEventFull[]);
        setState("ready");
      });
  }, []);

  return { events, state };
}

export function useOrganisers() {
  const [organisers, setOrganisers] = useState<Organiser[]>([]);
  useEffect(() => {
    supabase
      .from("organisers")
      .select("id,slug,name,description")
      .order("name")
      .then(({ data }) => setOrganisers((data ?? []) as Organiser[]));
  }, []);
  return organisers;
}

/** 1500 -> "£15", 1250 -> "£12.50", 0 -> "Free" */
export function money(pence: number): string {
  if (pence === 0) return "Free";
  return `£${(pence / 100).toFixed(pence % 100 === 0 ? 0 : 2)}`;
}

/** "From £10" for an event card, or null when no ticket types are set up */
export function fromPrice(types: { price_pence: number }[] | undefined): string | null {
  if (!types || types.length === 0) return null;
  const min = Math.min(...types.map((t) => t.price_pence));
  return min === 0 ? "Free" : `From ${money(min)}`;
}
