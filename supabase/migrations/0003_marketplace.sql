-- =====================================================================
-- Marketplace look: cities, organisers (promoter / brand pages) and
-- ticket types, plus the links from events to them.
--
-- Run in Supabase: SQL Editor > New query > paste > Run.
-- Order: 0001, seed, 0002, then THIS file.
--
-- Ticket types are display-only for now: there is no checkout, no payment
-- and no QR code yet. Everything seeded below is made-up demo data.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table public.cities (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  name        text not null unique check (char_length(name) between 1 and 60),
  country     text not null default 'UK',
  sort_order  integer not null default 100,
  is_active   boolean not null default true
);

create table public.organisers (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name         text not null check (char_length(name) between 1 and 80),
  description  text check (char_length(description) <= 500),
  created_at   timestamptz not null default now()
);

create table public.ticket_types (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.events(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 60),
  price_pence  integer not null check (price_pence >= 0),
  quantity     integer check (quantity is null or quantity > 0),
  sort_order   integer not null default 0
);

create index ticket_types_event_idx on public.ticket_types (event_id);

alter table public.events
  add column city_slug     text references public.cities(slug) on delete set null,
  add column organiser_id  uuid references public.organisers(id) on delete set null,
  add column image_url     text check (image_url is null or image_url ~ '^https://');

-- Guests can now pick any listed city (or "Other"), so drop the old London/Other rule.
-- submit_signup() below checks the city against the cities table instead.
alter table public.guests drop constraint guests_city_check;

-- ---------------------------------------------------------------------
-- 2. Security: same pattern as before. Lock everything, then open doors.
-- ---------------------------------------------------------------------

alter table public.cities       enable row level security;
alter table public.organisers   enable row level security;
alter table public.ticket_types enable row level security;

revoke all on public.cities, public.organisers, public.ticket_types from anon, authenticated;

-- Public may read cities and organisers (they are shown on the website)
grant select on public.cities, public.organisers to anon, authenticated;
create policy "public can read active cities"
  on public.cities for select to anon, authenticated using (is_active);
create policy "public can read organisers"
  on public.organisers for select to anon, authenticated using (true);

-- Public may read ticket types, but only for events that are published
grant select on public.ticket_types to anon, authenticated;
create policy "public can read tickets of published events"
  on public.ticket_types for select to anon, authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.is_published));

-- Admins manage all three
grant select, insert, update, delete on public.cities, public.organisers, public.ticket_types to authenticated;
create policy "admins manage cities"
  on public.cities for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admins manage organisers"
  on public.organisers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admins manage ticket types"
  on public.ticket_types for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- 3. Sign-up function: city must now be a listed city (or "Other").
--    Same arguments as 0002, so this simply replaces it.
-- ---------------------------------------------------------------------

create or replace function public.submit_signup(
  p_name              text,
  p_email             text,
  p_genres            text[],
  p_city              text,
  p_phone             text,
  p_email_consent     boolean,
  p_sms_consent       boolean,
  p_whatsapp_consent  boolean,
  p_consent_text      text,
  p_event_id          uuid default null,
  p_website           text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed_genres constant text[] := array[
    'Afrobeats / Amapiano','House / Tech House','R&B / Hip-Hop',
    'UK Garage / Grime','Drum & Bass','Jazz / Soul / Neo-Soul',
    'Techno','Other'
  ];
  clean_name   text := btrim(coalesce(p_name, ''));
  clean_email  text := lower(btrim(coalesce(p_email, '')));
  clean_genres text[] := coalesce(p_genres, '{}');
  clean_city   text := coalesce(nullif(btrim(coalesce(p_city, '')), ''), 'London');
  v_email      boolean := p_email_consent is true;
  v_sms        boolean := p_sms_consent is true;
  v_wa         boolean := p_whatsapp_consent is true;
  v_phone      text;
  v_guest_id   uuid;
begin
  if btrim(coalesce(p_website, '')) <> '' then
    return;
  end if;

  if char_length(clean_name) < 1 or char_length(clean_name) > 100 then
    raise exception 'invalid_name';
  end if;

  if char_length(clean_email) > 254
     or clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email';
  end if;

  if clean_city <> 'Other'
     and not exists (select 1 from public.cities where name = clean_city and is_active) then
    raise exception 'invalid_city';
  end if;

  if not (v_email or v_sms or v_wa) then
    raise exception 'consent_required';
  end if;

  if array_length(clean_genres, 1) is null then
    raise exception 'genre_required';
  end if;
  if array_length(clean_genres, 1) > 8
     or not (clean_genres <@ allowed_genres) then
    raise exception 'invalid_genres';
  end if;

  v_phone := public.normalize_phone(p_phone);
  if (v_sms or v_wa) and v_phone is null then
    raise exception 'phone_required';
  end if;
  if v_phone is not null and not (v_sms or v_wa) then
    raise exception 'phone_needs_consent';
  end if;

  if p_event_id is not null and not exists (
       select 1 from public.events where id = p_event_id and is_published
     ) then
    p_event_id := null;
  end if;

  insert into public.guests
    (name, email, genres, city, phone,
     email_consent, sms_consent, whatsapp_consent,
     consent_at, consent_text, source_event_id)
  values
    (clean_name, clean_email, clean_genres, clean_city, v_phone,
     v_email, v_sms, v_wa,
     now(), left(coalesce(p_consent_text, ''), 1000), p_event_id)
  on conflict ((lower(email))) do nothing;

  select id into v_guest_id from public.guests where lower(email) = clean_email;

  if p_event_id is not null and v_guest_id is not null then
    insert into public.guest_events (guest_id, event_id)
    values (v_guest_id, p_event_id)
    on conflict do nothing;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. DEMO DATA ONLY. Everything below is made up.
--    Organiser names carry "(demo)" and are not real companies.
-- ---------------------------------------------------------------------

insert into public.cities (slug, name, country, sort_order) values
  ('london',     'London',     'UK',          1),
  ('manchester', 'Manchester', 'UK',          2),
  ('birmingham', 'Birmingham', 'UK',          3),
  ('liverpool',  'Liverpool',  'UK',          4),
  ('leeds',      'Leeds',      'UK',          5),
  ('bristol',    'Bristol',    'UK',          6),
  ('glasgow',    'Glasgow',    'UK',          7),
  ('edinburgh',  'Edinburgh',  'UK',          8),
  ('cardiff',    'Cardiff',    'UK',          9),
  ('newcastle',  'Newcastle',  'UK',         10),
  ('ibiza',      'Ibiza',      'Spain',      11),
  ('amsterdam',  'Amsterdam',  'Netherlands',12),
  ('berlin',     'Berlin',     'Germany',    13)
on conflict do nothing;

insert into public.organisers (id, slug, name, description) values
  ('c0000000-0000-4000-8000-000000000001', 'nightfall-events',     'Nightfall Events',
     'Placeholder for the promoter. After-dark nights across London.'),
  ('c0000000-0000-4000-8000-000000000002', 'mainstage-live-demo',  'Mainstage Live (demo)',
     'Made-up large-scale promoter, to show how a bigger brand sits on the same platform.'),
  ('c0000000-0000-4000-8000-000000000003', 'warehouse-collective-demo', 'Warehouse Collective (demo)',
     'Made-up underground collective running bass and techno nights around the UK.')
on conflict do nothing;

-- Link the four original demo events
update public.events set city_slug = 'london',     organiser_id = 'c0000000-0000-4000-8000-000000000001'
  where id in ('11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444');
update public.events set city_slug = 'manchester', organiser_id = 'c0000000-0000-4000-8000-000000000003'
  where id = '22222222-2222-4222-8222-222222222222';

-- More demo events across the cities
insert into public.events (id, title, event_date, venue, genre, description, capacity, is_published, city_slug, organiser_id) values
  ('e0000000-0000-4000-8000-000000000001', 'Afro Nights: Summer Edit', now() + interval '12 days', 'The Glasshouse (demo)',     'Afrobeats / Amapiano',   'Afrobeats and amapiano, two floors, late licence.',    400, true, 'london',     'c0000000-0000-4000-8000-000000000001'),
  ('e0000000-0000-4000-8000-000000000002', 'Bassline Sessions',        now() + interval '17 days', 'Foundry Rooms (demo)',      'UK Garage / Grime',      'Garage, grime and bassline from open to close.',       350, true, 'birmingham', 'c0000000-0000-4000-8000-000000000003'),
  ('e0000000-0000-4000-8000-000000000003', 'Arena Night Out',          now() + interval '21 days', 'Northern Hall (demo)',      'R&B / Hip-Hop',          'Big-room R&B and hip-hop night.',                      900, true, 'manchester', 'c0000000-0000-4000-8000-000000000002'),
  ('e0000000-0000-4000-8000-000000000004', 'Leeds Jungle Takeover',    now() + interval '27 days', 'Mill Street Warehouse (demo)', 'Drum & Bass',         'Jungle and drum & bass on a full rig.',                500, true, 'leeds',      'c0000000-0000-4000-8000-000000000003'),
  ('e0000000-0000-4000-8000-000000000005', 'Docklands Techno',         now() + interval '30 days', 'Dockside Hangar (demo)',    'Techno',                 'Peak-time techno in a converted hangar.',              600, true, 'liverpool',  'c0000000-0000-4000-8000-000000000003'),
  ('e0000000-0000-4000-8000-000000000006', 'Sunset Terrace Opening',   now() + interval '45 days', 'Terraza Blanca (demo)',     'House / Tech House',     'Season opener: house music from sunset until late.',   700, true, 'ibiza',      'c0000000-0000-4000-8000-000000000002'),
  ('e0000000-0000-4000-8000-000000000007', 'Canal Side Jazz',          now() + interval '50 days', 'Brug Club (demo)',          'Jazz / Soul / Neo-Soul', 'Live jazz, soul and neo-soul by the water.',           250, true, 'amsterdam',  'c0000000-0000-4000-8000-000000000002'),
  ('e0000000-0000-4000-8000-000000000008', 'Berlin Warehouse Weekender', now() + interval '60 days', 'Kraftwerk Hall (demo)', 'Techno',                 'Two nights of techno in a former power station.',      1200, true, 'berlin',     'c0000000-0000-4000-8000-000000000002')
on conflict do nothing;

-- Ticket types (display only for now). Prices are in pence.
insert into public.ticket_types (event_id, name, price_pence, quantity, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'Early Bird',        1000, 100, 1),
  ('11111111-1111-4111-8111-111111111111', 'General Admission', 1500, 150, 2),
  ('11111111-1111-4111-8111-111111111111', 'VIP',               3500,  50, 3),
  ('22222222-2222-4222-8222-222222222222', 'General Admission', 1200, 150, 1),
  ('22222222-2222-4222-8222-222222222222', 'VIP',               3000,  50, 2),
  ('33333333-3333-4333-8333-333333333333', 'General Admission', 1800,  80, 1),
  ('33333333-3333-4333-8333-333333333333', 'Table for 4',       8000,  10, 2),
  ('e0000000-0000-4000-8000-000000000001', 'Early Bird',        1200, 150, 1),
  ('e0000000-0000-4000-8000-000000000001', 'General Admission', 1800, 200, 2),
  ('e0000000-0000-4000-8000-000000000001', 'VIP',               4500,  50, 3),
  ('e0000000-0000-4000-8000-000000000002', 'General Admission', 1000, 300, 1),
  ('e0000000-0000-4000-8000-000000000003', 'General Admission', 2500, 700, 1),
  ('e0000000-0000-4000-8000-000000000003', 'VIP',               6500, 200, 2),
  ('e0000000-0000-4000-8000-000000000004', 'General Admission', 1000, 400, 1),
  ('e0000000-0000-4000-8000-000000000005', 'Early Bird',        1400, 150, 1),
  ('e0000000-0000-4000-8000-000000000005', 'General Admission', 2000, 400, 2),
  ('e0000000-0000-4000-8000-000000000006', 'Standard',          3500, 500, 1),
  ('e0000000-0000-4000-8000-000000000006', 'Terrace VIP',      12000, 100, 2),
  ('e0000000-0000-4000-8000-000000000007', 'General Admission', 2200, 200, 1),
  ('e0000000-0000-4000-8000-000000000008', 'Weekend Pass',      6500, 900, 1),
  ('e0000000-0000-4000-8000-000000000008', 'Saturday Only',     3500, 300, 2);
