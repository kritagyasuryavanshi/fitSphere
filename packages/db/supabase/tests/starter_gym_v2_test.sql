-- Starter plans, second version: Gym Foundations for muscle building (20270118000000_starter_gym_v2.sql).
begin;
select plan(12);

create temp table plan_items as
  select s.week, s.day, si.position, i.slug, i.status, i.is_sample, si.type, si.prescription, si.cue
  from public.programs p
  join public.program_versions v on v.program_id = p.id and v.published_at is not null
  join public.program_sessions s on s.version_id = v.id
  join public.session_items si on si.session_id = s.id
  join public.content_items i on i.id = si.item_id
  where p.slug = 'gym-foundations-v2';

select is((select category_id || ':' || weeks || ':' || title || ':' || coalesce(coach_id::text, 'none') from public.programs where slug = 'gym-foundations-v2'),
  'gym:8:Gym Foundations:none', 'an 8-week Gym Foundations starter plan with no coach');
select ok(public.starter_ready((select id from public.programs where slug = 'gym-foundations-v2')), 'it is ready');
select is((select count(*)::int from (select distinct week, day from plan_items) x), 24, '8 weeks of 3 sessions');
select is_empty($$ select 1 from plan_items where status <> 'published' or is_sample $$, 'no session uses a sample or an unpublished lesson');
select is_empty($$ select 1 from plan_items where slug not in ('gym-warm-up', 'full-body-cool-down') group by week, day having count(*) <> 6 $$, 'six moves in every session');
select is_empty($$ select 1 from plan_items where type = 'sets' and cue !~ ('to ' || (prescription->>'reps') || ' reps') $$,
  'the prescribed reps are the top of the range the cue gives, which is when the app suggests more weight');
select is((select count(*)::int from public.content_items where slug in ('incline-dumbbell-press', 'dumbbell-lateral-raise', 'standing-calf-raise', 'seated-leg-curl', 'cable-triceps-pushdown')), 5, 'all 5 lessons exist');
select is((select array_agg(sum order by week) from (select week, sum((prescription->>'sets')::int)::int from plan_items where type = 'sets' and slug not in ('gym-warm-up', 'full-body-cool-down') group by week) x),
  array[36, 36, 40, 40, 48, 48, 48, 48], 'weekly working sets build from 36 to 48');
select is_empty($$ select 1 from plan_items where type = 'sets' and cue !~ 'reps' $$, 'every move says its rep range and when to go heavier');
select is_empty($$ select 1 from public.content_items i where i.slug in ('incline-dumbbell-press', 'dumbbell-lateral-raise', 'standing-calf-raise', 'seated-leg-curl', 'cable-triceps-pushdown')
    and (i.is_sample or i.status <> 'published' or not exists (select 1 from public.content_muscles m where m.item_id = i.id)) $$, 'the 5 lessons are published, with muscles');
select ok(not public.starter_ready((select id from public.programs where slug = 'gym-foundations')), 'the first Gym Foundations is retired');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select array_agg(slug) from public.starter_plans() where category_id = 'gym'), array['gym-foundations-v2'], 'a visitor sees only the new gym plan');
reset role;

select * from finish();
rollback;
