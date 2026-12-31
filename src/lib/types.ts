export type GuestEventLink = {
  event_id: string;
  checked_in_at: string | null;
};

export type Guest = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  city: string;
  genres: string[];
  email_consent: boolean;
  sms_consent: boolean;
  whatsapp_consent: boolean;
  consent_at: string | null;
  source_event_id: string | null;
  created_at: string;
  guest_events: GuestEventLink[];
};

export type EventRow = {
  id: string;
  title: string;
  event_date: string;
  venue: string;
  genre: string | null;
  description: string | null;
  capacity: number | null;
  is_published: boolean;
  city_slug: string | null;
  organiser_id: string | null;
  image_url: string | null;
  created_at: string;
};

export type City = {
  slug: string;
  name: string;
  country: string;
  sort_order: number;
};

export type Organiser = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
};

export type TicketType = {
  id: string;
  name: string;
  price_pence: number;
  quantity: number | null;
  sort_order: number;
};

/** An event as shown on the public site, with its city, organiser and ticket prices attached */
export type PublicEventFull = EventRow & {
  cities: { name: string; slug: string } | null;
  organisers: { name: string; slug: string } | null;
  ticket_types: Pick<TicketType, "price_pence">[];
};
