-- Starter plans, second version: Boxing Foundations (20270119000000_starter_boxing_v2.sql).
begin;
select plan(9);

create temp table plan_items as
  select s.week, s.day, s.title, si.position, i.slug, i.status, i.is_sample, si.type, si.prescription, si.cue
  from public.programs p
  join public.program_versions v on v.program_id = p.id and v.published_at is not null
  join public.program_sessions s on s.version_id = v.id
  join public.session_items si on si.session_id = s.id
  join public.content_items i on i.id = si.item_id
  where p.slug = 'boxing-foundations';

select is((select category_id || ':' || weeks || ':' || coalesce(coach_id::text, 'none') from public.programs where slug = 'boxing-foundations'), 'boxing:6:none', 'a 6-week boxing starter plan with no coach');
select ok(public.starter_ready((select id from public.programs where slug = 'boxing-foundations')), 'it is ready');
select is((select count(*)::int from (select distinct week, day from plan_items) x), 18, '6 weeks of 3 sessions');
select is_empty($$ select 1 from plan_items where status <> 'published' or is_sample $$, 'no session uses a sample or an unpublished lesson');
select is((select array_agg(w order by week) from (select week, max((prescription->>'work_s')::int) w from plan_items where slug = 'shadow-boxing' group by week) x),
  array[60, 60, 90, 90, 120, 120], 'rounds grow from 1 minute to 2, week by week');
select is((select min(week) from plan_items where slug = 'heavy-bag-rhythm'), 2::smallint, 'no bag in week 1');
select ok((select min(week * 1000 + day * 100 + position) from plan_items where slug = 'bag-safety') < (select min(week * 1000 + day * 100 + position) from plan_items where slug = 'heavy-bag-rhythm'), 'bag safety comes before the first bag round');
select is_empty($$ select 1 from plan_items where slug = 'heavy-bag-rhythm' and (cue !~ 'No bag' or cue !~ 'straight punches only') $$, 'every bag round keeps to straight punches and says what to do without a bag');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select array_agg(slug) from public.starter_plans() where category_id = 'boxing'), array['boxing-foundations'], 'a visitor sees only the new boxing plan');
reset role;

select * from finish();
rollback;
