-- Show six cities on the public site. Safe to run more than once.
insert into public.cities (slug, name, country, sort_order) values
  ('london',     'London',     'UK',       1),
  ('algarve',    'Algarve',    'Portugal', 2),
  ('manchester', 'Manchester', 'UK',       3),
  ('ibiza',      'Ibiza',      'Spain',    4),
  ('pattaya',    'Pattaya',    'Thailand', 5),
  ('liverpool',  'Liverpool',  'UK',       6)
on conflict (slug) do update set sort_order = excluded.sort_order, is_active = true;

-- Hide the others (nothing is deleted)
update public.cities set is_active = false
where slug not in ('london', 'algarve', 'manchester', 'ibiza', 'pattaya', 'liverpool');
