-- Demo tidy-up. Safe to run more than once. Demo data only.

-- 1. Give the "Lovers Rock" event a city and promoter if it has none.
--    (Change 'london' to any city slug: london, algarve, manchester, ibiza, pattaya, liverpool.)
update public.events
set city_slug = coalesce(city_slug, 'london'),
    organiser_id = coalesce(organiser_id, 'c0000000-0000-4000-8000-000000000001')
where title ilike '%lovers rock%'
  and (city_slug is null or organiser_id is null);

-- 2. Spread the made-up guests across the six active cities so the
--    dashboard pie chart and city filter have something to show.
--    Only touches guests whose email ends in example.com / example.org,
--    so a real sign-up is never changed.
update public.guests g
set city = (array['London','London','Manchester','Liverpool','Ibiza','Algarve','Pattaya'])
           [1 + (abs(hashtext(g.id::text)) % 7)]
where g.email ~* '@example\.(com|org)$';
