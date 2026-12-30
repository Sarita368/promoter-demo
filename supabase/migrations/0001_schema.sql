-- =====================================================================
-- Events & Promotions demo: database schema + security rules
-- Run in Supabase: SQL Editor > New query > paste > Run.
-- Safe to read top to bottom: every table is locked down first, then
-- we open only the specific doors we want.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table public.events (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 120),
  event_date    timestamptz not null,
  venue         text not null check (char_length(venue) between 1 and 120),
  genre         text,
  description   text check (char_length(description) <= 1000),
  capacity      integer check (capacity is null or capacity > 0),
  is_published  boolean not null default false,
  created_at    timestamptz not null default now()
);

create table public.guests (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(name) between 1 and 100),
  email              text not null check (char_length(email) <= 254),
  genres             text[] not null default '{}',
  marketing_consent  boolean not null default false,
  consent_at         timestamptz,
  consent_text       text,           -- exact wording the person agreed to
  created_at         timestamptz not null default now()
);

-- One person per email address, case-insensitive
create unique index guests_email_unique on public.guests (lower(email));

-- Which guests are on which event's list, and whether they arrived
create table public.guest_events (
  guest_id       uuid not null references public.guests(id) on delete cascade,
  event_id       uuid not null references public.events(id) on delete cascade,
  checked_in_at  timestamptz,
  created_at     timestamptz not null default now(),
  primary key (guest_id, event_id)
);

create index guest_events_event_idx on public.guest_events (event_id);

-- Who counts as an admin. Add a row by hand for each trusted login.
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------------------------------------------------------------------
-- Helper: is the current logged-in user an admin?
-- security definer so it can read the admins table; it only ever returns
-- true/false about the caller, never anyone else's data.
-- ---------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- Row-level security: ON for everything, then explicit policies.
-- With RLS on and no policy, the answer is "no rows, no writes".
-- ---------------------------------------------------------------------

alter table public.events       enable row level security;
alter table public.guests       enable row level security;
alter table public.guest_events enable row level security;
alter table public.admins       enable row level security;

-- Belt and braces: take away table-level rights from the public roles,
-- then give back only what is needed.
revoke all on public.events, public.guests, public.guest_events, public.admins
  from anon, authenticated;

-- Public visitors may read PUBLISHED events only (these are advertised anyway).
grant select on public.events to anon, authenticated;
create policy "public can read published events"
  on public.events for select
  to anon, authenticated
  using (is_published = true);

-- Admins: full access to the working tables.
grant select, insert, update, delete on public.events       to authenticated;
grant select, insert, update, delete on public.guests       to authenticated;
grant select, insert, update, delete on public.guest_events to authenticated;
grant select on public.admins to authenticated;

create policy "admins manage events"
  on public.events for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins manage guests"
  on public.guests for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins manage guest_events"
  on public.guest_events for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins can see admins"
  on public.admins for select
  to authenticated
  using (public.is_admin());

-- NOTE: there is deliberately NO policy and NO grant letting "anon" touch
-- guests, guest_events or admins. Public visitors cannot read, insert,
-- update or delete guest details directly. The only way in is the function below.

-- ---------------------------------------------------------------------
-- The ONE public door: submit_signup()
-- It writes a guest and returns nothing, so the page can never read
-- anyone's details back (and can't tell whether an email already exists).
-- ---------------------------------------------------------------------

create or replace function public.submit_signup(
  p_name          text,
  p_email         text,
  p_genres        text[],
  p_consent       boolean,
  p_consent_text  text,
  p_event_id      uuid default null,
  p_website       text default ''   -- honeypot: real people leave this empty
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed_genres constant text[] := array[
    'House','Techno','Drum & Bass','Jungle',
    'UK Garage','Afrobeats','Hip-Hop / R&B','Jazz / Soul'
  ];
  clean_name   text := btrim(coalesce(p_name, ''));
  clean_email  text := lower(btrim(coalesce(p_email, '')));
  clean_genres text[] := coalesce(p_genres, '{}');
  v_guest_id   uuid;
begin
  -- Bots fill hidden fields. Pretend success, store nothing.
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

  -- Consent must be a deliberate yes. No tick, no sign-up.
  if p_consent is distinct from true then
    raise exception 'consent_required';
  end if;

  if array_length(clean_genres, 1) is null then
    raise exception 'genre_required';
  end if;
  if array_length(clean_genres, 1) > 8
     or not (clean_genres <@ allowed_genres) then
    raise exception 'invalid_genres';
  end if;

  -- Only attach a real, published event
  if p_event_id is not null and not exists (
       select 1 from public.events where id = p_event_id and is_published
     ) then
    p_event_id := null;
  end if;

  insert into public.guests
    (name, email, genres, marketing_consent, consent_at, consent_text)
  values
    (clean_name, clean_email, clean_genres, true, now(),
     left(coalesce(p_consent_text, ''), 500))
  on conflict ((lower(email))) do nothing;
  -- If the email already exists we do NOT overwrite it: a stranger must not be
  -- able to change someone else's details just by typing their email.

  select id into v_guest_id from public.guests where lower(email) = clean_email;

  if p_event_id is not null and v_guest_id is not null then
    insert into public.guest_events (guest_id, event_id)
    values (v_guest_id, p_event_id)
    on conflict do nothing;
  end if;
end;
$$;

revoke all on function public.submit_signup(text, text, text[], boolean, text, uuid, text) from public;
grant execute on function public.submit_signup(text, text, text[], boolean, text, uuid, text)
  to anon, authenticated;
