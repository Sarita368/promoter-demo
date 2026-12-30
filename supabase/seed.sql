-- =====================================================================
-- DEMO DATA ONLY. Every name and email below is made up.
-- Emails use example.com / example.org, which are reserved and never deliver.
-- Run in the Supabase SQL Editor AFTER 0001_schema.sql.
-- (The SQL Editor runs as an owner role, so it is not blocked by RLS.)
-- =====================================================================

insert into public.events (id, title, event_date, venue, genre, description, capacity, is_published) values
  ('11111111-1111-4111-8111-111111111111', 'Midnight Warehouse',   now() + interval '10 days', 'The Old Depot (demo)',   'House',        'A long night of deep and tech house.', 300, true),
  ('22222222-2222-4222-8222-222222222222', 'Low End Theory Night', now() + interval '24 days', 'Basement Hall (demo)',   'Drum & Bass',  'Jungle and drum & bass all night.',     200, true),
  ('33333333-3333-4333-8333-333333333333', 'Sunday Soul Session',  now() + interval '38 days', 'Riverside Room (demo)',  'Jazz / Soul',  'Live band, vinyl sets, late licence.',  120, true),
  ('44444444-4444-4444-8444-444444444444', 'Autumn Closer (past)', now() - interval '20 days', 'The Old Depot (demo)',   'Techno',       'Last season finale.',                   300, false);

insert into public.guests (id, name, email, genres, marketing_consent, consent_at, consent_text, created_at) values
  ('a0000000-0000-4000-8000-000000000001', 'Alex Demo',     'alex.demo@example.com',     '{House,Techno}',                     true, now() - interval '30 days', 'Demo consent wording', now() - interval '30 days'),
  ('a0000000-0000-4000-8000-000000000002', 'Bea Sample',    'bea.sample@example.com',    '{"Drum & Bass",Jungle}',             true, now() - interval '28 days', 'Demo consent wording', now() - interval '28 days'),
  ('a0000000-0000-4000-8000-000000000003', 'Casey Test',    'casey.test@example.org',    '{"UK Garage",House}',                true, now() - interval '26 days', 'Demo consent wording', now() - interval '26 days'),
  ('a0000000-0000-4000-8000-000000000004', 'Dana Example',  'dana.example@example.com',  '{Afrobeats,"Hip-Hop / R&B"}',        true, now() - interval '21 days', 'Demo consent wording', now() - interval '21 days'),
  ('a0000000-0000-4000-8000-000000000005', 'Eli Placeholder','eli.placeholder@example.com','{"Jazz / Soul"}',                  true, now() - interval '19 days', 'Demo consent wording', now() - interval '19 days'),
  ('a0000000-0000-4000-8000-000000000006', 'Fay Mockup',    'fay.mockup@example.org',    '{Techno,"Drum & Bass"}',             true, now() - interval '15 days', 'Demo consent wording', now() - interval '15 days'),
  ('a0000000-0000-4000-8000-000000000007', 'Gus Fakename',  'gus.fakename@example.com',  '{House}',                            true, now() - interval '12 days', 'Demo consent wording', now() - interval '12 days'),
  ('a0000000-0000-4000-8000-000000000008', 'Hana Dummy',    'hana.dummy@example.com',    '{"Jazz / Soul","Hip-Hop / R&B"}',    true, now() - interval '9 days',  'Demo consent wording', now() - interval '9 days'),
  ('a0000000-0000-4000-8000-000000000009', 'Ivo Testington','ivo.testington@example.org','{Jungle,"UK Garage"}',                true, now() - interval '6 days',  'Demo consent wording', now() - interval '6 days'),
  ('a0000000-0000-4000-8000-000000000010', 'Jo Madeup',     'jo.madeup@example.com',     '{House,Afrobeats}',                  true, now() - interval '3 days',  'Demo consent wording', now() - interval '3 days'),
  ('a0000000-0000-4000-8000-000000000011', 'Kit Notreal',   'kit.notreal@example.com',   '{Techno}',                           true, now() - interval '2 days',  'Demo consent wording', now() - interval '2 days'),
  ('a0000000-0000-4000-8000-000000000012', 'Lou Pretend',   'lou.pretend@example.org',   '{"Drum & Bass"}',                    true, now() - interval '1 day',   'Demo consent wording', now() - interval '1 day');

insert into public.guest_events (guest_id, event_id, checked_in_at) values
  -- Past event: most people arrived
  ('a0000000-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', now() - interval '20 days'),
  ('a0000000-0000-4000-8000-000000000006', '44444444-4444-4444-8444-444444444444', now() - interval '20 days'),
  ('a0000000-0000-4000-8000-000000000011', '44444444-4444-4444-8444-444444444444', null),
  -- Upcoming events: nobody checked in yet
  ('a0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', null),
  ('a0000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', null),
  ('a0000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', null),
  ('a0000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', null),
  ('a0000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', null),
  ('a0000000-0000-4000-8000-000000000009', '22222222-2222-4222-8222-222222222222', null),
  ('a0000000-0000-4000-8000-000000000012', '22222222-2222-4222-8222-222222222222', null),
  ('a0000000-0000-4000-8000-000000000005', '33333333-3333-4333-8333-333333333333', null),
  ('a0000000-0000-4000-8000-000000000008', '33333333-3333-4333-8333-333333333333', null);
