-- Made-up events for Algarve and Pattaya. Safe to run more than once.
insert into public.events (id, title, event_date, venue, genre, description, capacity, is_published, city_slug, organiser_id) values
  ('f0000000-0000-4000-8000-000000000001', 'Algarve Sunset Sessions', now() + interval '70 days', 'Praia Terrace (demo)', 'House',
   'Made-up demo event: a sunset beach session.', 300, true, 'algarve', 'c0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000002', 'Pattaya Beach Party', now() + interval '80 days', 'Palm Beach Club (demo)', 'House',
   'Made-up demo event: an evening party on the sand.', 300, true, 'pattaya', 'c0000000-0000-4000-8000-000000000001')
on conflict do nothing;
