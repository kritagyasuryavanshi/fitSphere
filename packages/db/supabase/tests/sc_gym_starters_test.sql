-- New-user path M7: the S&C Athletic Base and Gym Foundations starter plans (20270109000000_sc_gym_starters.sql).
begin;
select plan(9);

create temp table plan_items as
  select p.slug as plan, s.week, s.day, si.position, i.slug, i.status, i.is_sample, si.type, si.prescription
  from public.programs p
  join public.program_versions v on v.program_id = p.id and v.published_at is not null
  join public.program_sessions s on s.version_id = v.id
  join public.session_items si on si.session_id = s.id
  join public.content_items i on i.id = si.item_id
  where p.slug in ('sc-athletic-base', 'gym-foundations');

select is((select array_agg(slug || ':' || category_id || ':' || coalesce(coach_id::text, 'none') order by slug) from public.programs where slug in ('sc-athletic-base', 'gym-foundations')),
  array['gym-foundations:gym:none', 'sc-athletic-base:sc:none'], 'two starter plans with no coach');
select ok(not public.starter_ready((select id from public.programs where slug = 'sc-athletic-base')), 'S&C Athletic Base is retired by 20270117000000');
select ok(not public.starter_ready((select id from public.programs where slug = 'gym-foundations')), 'the first Gym Foundations is retired by 20270118000000');
select is((select count(*)::int from (select distinct plan, week, day from plan_items) x), 24, '4 weeks of 3 sessions each');
select is_empty($$ select 1 from plan_items where status <> 'published' or is_sample $$, 'no session uses a sample or an unpublished lesson');
select is_empty($$ select 1 from (select plan, week, day, min(position) f, max(position) l from plan_items group by 1, 2, 3) s
  where (select slug from plan_items p where p.plan = s.plan and p.week = s.week and p.day = s.day and p.position = s.f) not in ('sc-warm-up', 'gym-warm-up')
     or (select slug from plan_items p where p.plan = s.plan and p.week = s.week and p.day = s.day and p.position = s.l) <> 'full-body-cool-down' $$,
  'every session opens with a warm-up and ends with the cool-down');
select is((select array_agg(distinct (prescription->>'sets') || 'x' || (prescription->>'reps') order by (prescription->>'sets') || 'x' || (prescription->>'reps'))
  from plan_items where plan = 'gym-foundations' and type = 'sets'), array['2x10', '3x10', '3x8'], 'Gym Foundations runs 2 x 10, 3 x 10, then 3 x 8');
select is_empty($$ select 1 from public.content_items i join public.disciplines d on d.id = i.discipline_id
  where i.slug in ('glute-bridge', 'dumbbell-row', 'reverse-lunge', 'dead-bug', 'snap-down', 'sc-warm-up', 'gym-warm-up', 'full-body-cool-down')
    and (d.category_id <> 'sc' or cardinality(i.supports) = 0 or i.is_sample or i.status <> 'published') $$, 'the 8 new S&C cards are published with supports tags');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.starter_plans()), 4, 'a visitor sees four free plans: boxing, gym and the two new S&C ones');
reset role;

select * from finish();
rollback;
