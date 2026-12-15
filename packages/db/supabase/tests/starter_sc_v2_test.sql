-- Starter plans, second version: S&C Build Your Base and Build Your Base: Home (20270117000000_starter_sc_v2.sql).
begin;
select plan(20);

create temp table plan_items as
  select p.slug as plan, s.week, s.day, si.position, i.slug, i.status, i.is_sample, si.type, si.prescription, si.cue
  from public.programs p
  join public.program_versions v on v.program_id = p.id and v.published_at is not null
  join public.program_sessions s on s.version_id = v.id
  join public.session_items si on si.session_id = s.id
  join public.content_items i on i.id = si.item_id
  where p.slug in ('sc-build-your-base', 'sc-build-your-base-home');

select is((select array_agg(slug || ':' || category_id || ':' || weeks || ':' || coalesce(coach_id::text, 'none') order by slug) from public.programs where kind = 'starter' and slug like 'sc-build-your-base%'),
  array['sc-build-your-base:sc:8:none', 'sc-build-your-base-home:sc:8:none'], 'two 8-week S&C starter plans with no coach');
select ok(public.starter_ready((select id from public.programs where slug = 'sc-build-your-base')), 'Build Your Base is ready');
select ok(public.starter_ready((select id from public.programs where slug = 'sc-build-your-base-home')), 'Build Your Base: Home is ready');
select is((select count(*)::int from (select distinct plan, week, day from plan_items) x), 48, '8 weeks of 3 sessions in each plan');
select is_empty($$ select 1 from plan_items where status <> 'published' or is_sample $$, 'no session uses a sample or an unpublished lesson');
select is_empty($$ select 1 from (select plan, week, day, min(position) f, max(position) l from plan_items group by 1, 2, 3) s
  where (select slug from plan_items p where p.plan = s.plan and p.week = s.week and p.day = s.day and p.position = s.f) <> 'sc-warm-up'
     or (select slug from plan_items p where p.plan = s.plan and p.week = s.week and p.day = s.day and p.position = s.l) <> 'full-body-cool-down' $$,
  'every session opens with the warm-up and ends with the cool-down');
select is((select array_agg((prescription->>'sets') || 'x' || (prescription->>'reps') order by week) from plan_items
  where plan = 'sc-build-your-base' and slug = 'back-squat' and day = 1), array['2x5', '3x5', '3x5', '3x5', '3x5', '3x5', '3x5', '3x5'], 'the gym squat runs 2 x 5 in week 1, then 3 x 5');
select is((select array_agg((prescription->>'reps') order by week) from plan_items
  where plan = 'sc-build-your-base-home' and slug = 'goblet-squat' and day = 1), array['8', '8', '9', '10', '11', '12', '8', '10'], 'the home squat adds a rep a week, then goes heavier in week 7');
select is_empty($$ select 1 from plan_items where type = 'sets' and slug not in ('sc-warm-up', 'full-body-cool-down') and cue = '' $$, 'every set item says how to progress');
select is_empty($$ select 1 from public.content_items i where i.slug in ('sc-intervals', 'suitcase-carry', 'one-arm-press', 'push-up', 'barbell-deadlift', 'barbell-bench-press')
    and (i.is_sample or i.status <> 'published' or not exists (select 1 from public.content_muscles m where m.item_id = i.id)) $$, 'the 6 lessons are published, with muscles');

-- The old plan is retired: off the start page, cannot be started, and its athletes keep it.
select ok(not public.starter_ready((select id from public.programs where slug = 'sc-athletic-base')), 'S&C Athletic Base is retired');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select array_agg(slug order by slug) from public.starter_plans() where category_id = 'sc'), array['sc-build-your-base', 'sc-build-your-base-home'], 'a visitor sees only the new S&C plans');
reset role;

-- Only the migration seeds and retires.
select ok(not has_function_privilege('authenticated', 'public.seed_starter(jsonb, jsonb)', 'execute')
  and not has_function_privilege('anon', 'public.retire_starters(text[], text[])', 'execute')
  and not has_function_privilege('authenticated', 'public.retire_starters(text[], text[])', 'execute'), 'no app user can seed or retire plans');

-- An athlete already in the old plan keeps it; a new one cannot start it.
insert into auth.users (id, email, email_confirmed_at) values
  ('c0000000-0000-0000-0000-0000000000c7', 'old@t.test', now()), ('d0000000-0000-0000-0000-0000000000d7', 'new@t.test', now());
update public.profiles set display_name = 'Old', date_of_birth = '1998-06-12' where id = 'c0000000-0000-0000-0000-0000000000c7';
update public.profiles set display_name = 'New', date_of_birth = '1998-06-12' where id = 'd0000000-0000-0000-0000-0000000000d7';
insert into public.athlete_basics (user_id, days_per_week) values ('c0000000-0000-0000-0000-0000000000c7', 3), ('d0000000-0000-0000-0000-0000000000d7', 3);
insert into public.enrollments (program_id, athlete_id, invite_code, start_date)
  values ((select id from public.programs where slug = 'sc-athletic-base'), 'c0000000-0000-0000-0000-0000000000c7', null, public.india_today() - 7);
create temp table plan_ids as select slug, id from public.programs where kind = 'starter';
grant select on plan_ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000000c7","role":"authenticated"}', true);
select is((select title from public.my_programs()), 'S&C Athletic Base', 'an athlete already in the old plan still has it');
select ok((select count(*) from public.program_sessions s where s.version_id = (select version_id from public.my_programs())) = 12, 'and can read all its sessions');
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000000d7","role":"authenticated"}', true);
select throws_ok($$ select public.start_starter((select id from plan_ids where slug = 'sc-athletic-base')) $$, '22023', 'not_ready', 'a new athlete cannot start the retired plan');
select lives_ok($$ select public.start_starter((select id from plan_ids where slug = 'sc-build-your-base-home')) $$, 'but can start the new home plan');
reset role;

-- Retiring waits for every replacement to be ready: a lesson in review blocks it, and nothing is retired.
update public.content_items set status = 'in_review' where slug = 'suitcase-carry';
select throws_like($$ select public.retire_starters(array['sc-build-your-base'], array['sc-build-your-base-home']) $$,
  'starter plans not ready, so nothing is retired: %suitcase-carry%', 'a lesson in review stops the retire, and names it');
select is((select retired_at from public.programs where slug = 'sc-build-your-base'), null, 'and the plan it would retire stays on offer');
select throws_like($$ select public.retire_starters(array['sc-build-your-base'], array[]::text[]) $$, 'name the replacement plans%', 'retiring with no replacements named fails');

select * from finish();
rollback;
