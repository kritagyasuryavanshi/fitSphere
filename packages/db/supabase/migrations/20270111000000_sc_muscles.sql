-- S&C library tiles show the muscle map like gym tiles do. The first muscle in each list is the primary one.
-- Warm-ups and the cool-down list the muscles they prepare or stretch. Nutrition articles get none.
insert into public.content_muscles (item_id, muscle_id, is_primary)
select i.id, m.id, m.n = 1
from (values
  ('barbell-deadlift', array['hamstrings', 'glutes', 'lower_back', 'quads', 'upper_back', 'forearms']),
  ('dumbbell-row', array['lats', 'upper_back', 'rear_shoulders', 'biceps']),
  ('glute-bridge', array['glutes', 'hamstrings']),
  ('goblet-squat', array['quads', 'glutes', 'abs']),
  ('guard-push-up', array['chest', 'triceps', 'front_shoulders', 'abs']),
  ('reverse-lunge', array['quads', 'glutes', 'hamstrings']),
  ('kettlebell-swing', array['glutes', 'hamstrings', 'lower_back', 'abs', 'forearms']),
  ('med-ball-rotational-throw', array['obliques', 'abs', 'glutes', 'front_shoulders']),
  ('snap-down', array['quads', 'glutes', 'calves']),
  ('battle-rope-intervals', array['front_shoulders', 'side_shoulders', 'forearms', 'abs']),
  ('dead-bug', array['abs', 'obliques']),
  ('pallof-press', array['obliques', 'abs']),
  ('plank-variations', array['abs', 'obliques', 'front_shoulders']),
  ('full-body-cool-down', array['hamstrings', 'glutes', 'quads', 'lower_back', 'chest']),
  ('gym-warm-up', array['glutes', 'quads', 'upper_back', 'front_shoulders']),
  ('hip-mobility-flow', array['glutes', 'hamstrings', 'quads']),
  ('sc-warm-up', array['glutes', 'quads', 'hamstrings', 'upper_back'])
) as v(slug, muscles)
join public.content_items i on i.slug = v.slug
cross join lateral unnest(v.muscles) with ordinality as m(id, n)
on conflict (item_id, muscle_id) do nothing;
