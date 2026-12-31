-- =====================================================================
-- Paul's notes: new genre list, phone number, city, separate consent
-- for email / SMS / WhatsApp, and the event someone first signed up from.
--
-- Run in Supabase: SQL Editor > New query > paste > Run.
-- Order: 0001_schema.sql, seed.sql, then THIS file.
-- Safe to run once on a database that already has the demo data: it
-- converts the old genre names to the new ones.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. New columns
-- ---------------------------------------------------------------------

alter table public.guests rename column marketing_consent to email_consent;

alter table public.guests
  add column phone             text,
  add column sms_consent       boolean not null default false,
  add column whatsapp_consent  boolean not null default false,
  add column city              text not null default 'London',
  add column source_event_id   uuid references public.events(id) on delete set null;

alter table public.guests
  add constraint guests_city_check check (city in ('London', 'Other')),
  add constraint guests_phone_check check (phone is null or phone ~ '^\+[0-9]{9,15}$'),
  -- Data minimisation: only keep a phone number for someone who agreed to be
  -- contacted on it, and never promise a channel we have no number for.
  add constraint guests_phone_consent_check check (
    (phone is null) = (not (sms_consent or whatsapp_consent))
  );

-- ---------------------------------------------------------------------
-- 2. Convert existing demo data to the new genre names
-- ---------------------------------------------------------------------

create or replace function pg_temp.map_genre(g text) returns text
language sql immutable as $$
  select case g
    when 'House'         then 'House / Tech House'
    when 'Jungle'        then 'Drum & Bass'
    when 'UK Garage'     then 'UK Garage / Grime'
    when 'Afrobeats'     then 'Afrobeats / Amapiano'
    when 'Hip-Hop / R&B' then 'R&B / Hip-Hop'
    when 'Jazz / Soul'   then 'Jazz / Soul / Neo-Soul'
    else g
  end
$$;

update public.guests g
set genres = coalesce((
  select array_agg(distinct pg_temp.map_genre(x) order by pg_temp.map_genre(x))
  from unnest(g.genres) as x
), '{}');

update public.events set genre = pg_temp.map_genre(genre) where genre is not null;

-- ---------------------------------------------------------------------
-- 3. Phone number tidy-up (same rules as the app, so both agree)
-- ---------------------------------------------------------------------

create or replace function public.normalize_phone(p text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  s text := regexp_replace(coalesce(p, ''), '[ \-().]', '', 'g');
begin
  if s = '' then
    return null;
  end if;
  if s like '00%' then
    s := '+' || substr(s, 3);
  elsif s ~ '^0[0-9]{10}$' then
    s := '+44' || substr(s, 2);   -- UK number written 07...
  end if;
  if s !~ '^\+[0-9]{9,15}$' then
    raise exception 'invalid_phone';
  end if;
  return s;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. The public sign-up function, rebuilt for the new fields
--    (the old version had a different set of arguments, so remove it)
-- ---------------------------------------------------------------------

drop function if exists public.submit_signup(text, text, text[], boolean, text, uuid, text);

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
  p_website           text default ''   -- honeypot: real people leave this empty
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

  if clean_city not in ('London', 'Other') then
    raise exception 'invalid_city';
  end if;

  -- Consent is a deliberate yes, per channel. No tick at all, no sign-up.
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

  v_phone := public.normalize_phone(p_phone);   -- raises invalid_phone
  if (v_sms or v_wa) and v_phone is null then
    raise exception 'phone_required';
  end if;
  if v_phone is not null and not (v_sms or v_wa) then
    raise exception 'phone_needs_consent';
  end if;

  -- Only attach a real, published event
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

revoke all on function public.submit_signup(text, text, text[], text, text, boolean, boolean, boolean, text, uuid, text) from public;
grant execute on function public.submit_signup(text, text, text[], text, text, boolean, boolean, boolean, text, uuid, text)
  to anon, authenticated;

-- normalize_phone is only used inside submit_signup, so the public doesn't need to call it
revoke all on function public.normalize_phone(text) from public;
grant execute on function public.normalize_phone(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. DEMO ONLY: give the made-up seed guests made-up contact details.
--    Numbers are in the 07700 900xxx range, which is reserved for fiction.
--    Delete this block (and the seed guests) before using real data.
-- ---------------------------------------------------------------------

update public.guests g
set phone = v.phone,
    sms_consent = v.sms,
    whatsapp_consent = v.wa,
    city = v.city
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, '+447700900001', false, true,  'London'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, '+447700900002', true,  true,  'London'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, '+447700900004', false, true,  'London'),
  ('a0000000-0000-4000-8000-000000000006'::uuid, '+447700900006', true,  false, 'Other'),
  ('a0000000-0000-4000-8000-000000000008'::uuid, '+447700900008', false, true,  'London'),
  ('a0000000-0000-4000-8000-000000000010'::uuid, '+447700900010', true,  true,  'Other'),
  ('a0000000-0000-4000-8000-000000000012'::uuid, '+447700900012', false, true,  'London')
) as v(id, phone, sms, wa, city)
where g.id = v.id;
