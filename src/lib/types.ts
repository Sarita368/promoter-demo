export type GuestEventLink = {
  event_id: string;
  checked_in_at: string | null;
};

export type Guest = {
  id: string;
  name: string;
  email: string;
  genres: string[];
  marketing_consent: boolean;
  consent_at: string | null;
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
  created_at: string;
};
