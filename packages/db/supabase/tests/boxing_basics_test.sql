-- New-user path M2: the Boxing Basics starter plan and its lesson cards (20270105000000_boxing_basics.sql).
begin;
select plan(12);

create temp table plan_items as
  select s.week, s.day, si.position, i.slug, i.status, i.is_sample, si.type
  from public.programs p
  join public.program_versions v on v.program_id = p.id and v.published_at is not null
  join public.program_sessions s on s.version_id = v.id
  join public.session_items si on si.session_id = s.id
  join public.content_items i on i.id = si.item_id
  where p.slug = 'boxing-basics';

select is((select kind || '|' || coalesce(coach_id::text, 'no coach') || '|' || category_id from public.programs where slug = 'boxing-basics'), 'starter|no coach|boxing',
  'Boxing Basics is a boxing starter plan with no coach');
select ok(not public.starter_ready((select id from public.programs where slug = 'boxing-basics')), 'it is retired by 20270119000000, Boxing Foundations replaces it');
select is((select array_agg(distinct week order by week) from plan_items), array[1, 2, 3, 4]::smallint[], 'it runs 4 weeks');
select is((select count(*)::int from (select distinct week, day from plan_items) x), 12, 'with 3 sessions a week');
select is_empty($$ select 1 from (select week, day, min(position) first, max(position) last from plan_items group by week, day) s
  where (select slug from plan_items p where p.week = s.week and p.day = s.day and p.position = s.first) <> 'boxing-warm-up'
     or (select slug from plan_items p where p.week = s.week and p.day = s.day and p.position = s.last) <> 'boxing-cool-down' $$,
  'every session opens with the warm-up and ends with the cool-down');
select is_empty($$ select 1 from plan_items where status <> 'published' or is_sample $$, 'no session uses a sample or an unpublished lesson');
select is((select count(*)::int from public.content_items where slug in ('footwork-basics', 'one-two', 'skipping', 'parry', 'pivot', 'shadow-boxing', 'lead-hook', 'boxing-warm-up', 'boxing-cool-down')
  and status = 'published' and not is_sample and author_id is null), 9, 'the 9 new cards are published, real and written by FitSphere');
select is_empty($$ select 1 from public.content_items i where i.slug in ('footwork-basics', 'one-two', 'skipping', 'parry', 'pivot', 'shadow-boxing', 'lead-hook', 'boxing-warm-up', 'boxing-cool-down')
  and ((select count(*) from public.content_faults f where f.item_id = i.id) not between 3 and 5
    or (select count(*) from public.content_notes n where n.item_id = i.id and n.kind = 'cue') not between 3 and 5
    or (select count(*) from public.content_steps s where s.item_id = i.id) < 3) $$, 'each has steps, 3 to 5 cues and 3 to 5 faults');
select is((select count(*)::int from public.content_items where slug in ('stance', 'guard', 'jab', 'cross', 'slip') and status = 'published'), 5,
  'the first 5 movement cards are published too');

-- Anyone sees the plan.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select title from public.starter_plans() where slug = 'boxing-basics'), null, 'a visitor no longer sees Boxing Basics on the start page');
reset role;

-- Running the seed again changes nothing.
create temp table before as select (select count(*) from public.programs) p, (select count(*) from public.session_items) s, (select count(*) from public.content_faults) f;
select public.seed_boxing_basics();
select is((select count(*) from public.programs) || '|' || (select count(*) from public.session_items) || '|' || (select count(*) from public.content_faults),
  (select p || '|' || s || '|' || f from before), 'the seed is idempotent');
select is((select count(*)::int from public.programs where slug = 'boxing-basics'), 1, 'and makes one Boxing Basics plan');

select * from finish();
rollback;
