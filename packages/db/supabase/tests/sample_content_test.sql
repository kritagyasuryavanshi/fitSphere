-- M2-02: sample content for all three categories.
begin;
select plan(8);

select ok((select count(*) from public.content_items i join public.disciplines d on d.id = i.discipline_id where d.category_id = 'boxing' and i.kind = 'skill') >= 10, 'at least 10 boxing skills');
select ok((select count(*) from public.content_items i join public.disciplines d on d.id = i.discipline_id where d.category_id = 'sc') >= 8, 'at least 8 S&C exercises');
select ok((select count(*) from public.content_items i join public.disciplines d on d.id = i.discipline_id where d.category_id = 'gym') >= 10, 'at least 10 gym exercises');
-- The boxing movement cards replace their samples (20270102000000_movement_cards.sql, 20270105000000_boxing_basics.sql).
-- Nutrition guides are real FitSphere content and carry no training tags (20270106000100_nutrition_guides.sql).
select is_empty($$ select 1 from public.content_items where not is_sample and slug not in ('stance', 'guard', 'jab', 'cross', 'slip', 'footwork-basics', 'one-two', 'skipping', 'parry', 'pivot', 'shadow-boxing', 'lead-hook', 'boxing-warm-up', 'boxing-cool-down',
  -- 20270109000000_sc_gym_starters.sql
  'sc-warm-up', 'gym-warm-up', 'full-body-cool-down', 'goblet-squat', 'hip-mobility-flow', 'plank-variations', 'glute-bridge', 'guard-push-up', 'dumbbell-row',
  'pallof-press', 'kettlebell-swing', 'reverse-lunge', 'dead-bug', 'snap-down', 'back-squat', 'dumbbell-bench-press', 'barbell-row', 'romanian-deadlift',
  'overhead-press', 'lat-pulldown', 'dumbbell-curl',
  -- 20270117000000_starter_sc_v2.sql
  'barbell-bench-press', 'barbell-deadlift', 'push-up', 'sc-intervals', 'suitcase-carry', 'one-arm-press',
  -- 20270118000000_starter_gym_v2.sql
  'incline-dumbbell-press', 'dumbbell-lateral-raise', 'standing-calf-raise', 'seated-leg-curl', 'cable-triceps-pushdown',
  -- 20270119000000_starter_boxing_v2.sql
  'rear-uppercut', 'heavy-bag-rhythm', 'bag-safety', 'boxing-circuit') and kind <> 'guide' $$, 'every other seeded item is a sample');
select is_empty($$ select 1 from public.content_items where status <> 'published' and is_sample $$, 'every sample is published');
select is_empty($$ select 1 from public.content_items i where (select count(*) from public.content_steps s where s.item_id = i.id) < 3 or btrim(mistakes) = '' or btrim(safety) = '' $$,
  'every sample has 3 steps, mistakes and safety');
select is_empty($$ select 1 from public.content_items i join public.disciplines d on d.id = i.discipline_id join public.categories c on c.id = d.category_id
  where i.kind <> 'guide' and (c.uses_supports and cardinality(i.supports) = 0) or (c.uses_muscles and not exists (select 1 from public.content_muscles m where m.item_id = i.id)) $$,
  'S&C samples carry supports tags and gym samples carry muscle links');

-- Running the seed again adds nothing.
create temp table before_counts as select (select count(*) from public.content_items) i, (select count(*) from public.content_steps) s, (select count(*) from public.content_links) l, (select count(*) from public.content_muscles) m;
select public.seed_sample_content();
select is((select (select count(*) from public.content_items) || '|' || (select count(*) from public.content_steps) || '|' || (select count(*) from public.content_links) || '|' || (select count(*) from public.content_muscles)),
  (select i || '|' || s || '|' || l || '|' || m from before_counts), 'the seed is idempotent');

select * from finish();
rollback;
