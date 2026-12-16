-- New-user path M1 (docs/plans/new-user-path.md): FitSphere starter plans. Anyone reads a ready plan; a signed-up
-- athlete starts one with no invite and no coach; and nobody else, coach, reviewer or admin, reads their training.
begin;
select plan(22);

insert into auth.users (id, email, email_confirmed_at) values
  ('a0000000-0000-0000-0000-0000000000a2', 'coach@t.test', now()),
  ('c0000000-0000-0000-0000-0000000000c2', 'kabir@t.test', now()),
  ('d0000000-0000-0000-0000-0000000000d2', 'neha@t.test', now()),
  ('e0000000-0000-0000-0000-0000000000e2', 'admin@t.test', now()),
  ('f0000000-0000-0000-0000-0000000000f2', 'new@t.test', now());
insert into public.user_roles (user_id, role) values
  ('a0000000-0000-0000-0000-0000000000a2', 'coach'), ('e0000000-0000-0000-0000-0000000000e2', 'admin'), ('e0000000-0000-0000-0000-0000000000e2', 'reviewer');
update public.profiles set display_name = 'Kabir', date_of_birth = '1998-06-12' where id = 'c0000000-0000-0000-0000-0000000000c2';
update public.profiles set display_name = 'Neha', date_of_birth = '1996-02-02' where id = 'd0000000-0000-0000-0000-0000000000d2';
update public.profiles set display_name = 'New', date_of_birth = '1999-01-01' where id = 'f0000000-0000-0000-0000-0000000000f2';
insert into public.athlete_basics (user_id, days_per_week, injury_notes) values
  ('c0000000-0000-0000-0000-0000000000c2', 3, 'old left knee'), ('d0000000-0000-0000-0000-0000000000d2', 3, '');
insert into public.athlete_prefs (user_id, category_id, answers) values
  ('c0000000-0000-0000-0000-0000000000c2', 'boxing', '{}'), ('d0000000-0000-0000-0000-0000000000d2', 'boxing', '{}');

-- The guard card is approved; the rear uppercut is made a sample again here (it became real work in 20270119000000).
update public.content_items set status = 'published', published_at = now() where slug = 'guard';
update public.content_items set is_sample = true where slug = 'rear-uppercut';

-- Two starter plans: one uses only reviewed lessons, the other a sample. Starter plans have no coach.
insert into public.programs (id, kind, slug, category_id, title) values
  ('50000000-0000-0000-0000-000000000001', 'starter', 'boxing-basics-test', 'boxing', 'Boxing Basics'),
  ('50000000-0000-0000-0000-000000000002', 'starter', 'boxing-sample-test', 'boxing', 'Boxing Sample');
insert into public.program_versions (id, program_id, version, published_at, effective_from, title, summary, weeks) values
  ('51000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 1, now(), public.india_today() - 30, 'Boxing Basics', 'Four weeks from zero.', 4),
  ('51000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002', 1, now(), public.india_today() - 30, 'Boxing Sample', 'Not ready.', 4);
insert into public.program_sessions (id, version_id, week, day, position, title) values
  ('52000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', 1, 1, 1, 'Guard'),
  ('52000000-0000-0000-0000-000000000002', '51000000-0000-0000-0000-000000000002', 1, 1, 1, 'Hook');
insert into public.session_items (session_id, position, item_id, type, prescription) values
  ('52000000-0000-0000-0000-000000000001', 1, (select id from public.content_items where slug = 'guard'), 'rounds', '{"rounds": 2, "work_s": 60, "rest_s": 30}'),
  ('52000000-0000-0000-0000-000000000002', 1, (select id from public.content_items where slug = 'rear-uppercut'), 'rounds', '{"rounds": 2, "work_s": 60, "rest_s": 30}');

select throws_ok($$ insert into public.programs (kind, slug, coach_id, category_id, title) values ('starter', 'x-test', 'a0000000-0000-0000-0000-0000000000a2', 'boxing', 'X') $$,
  '23514', null, 'a starter plan can never have a coach');
select throws_ok($$ insert into public.programs (kind, category_id, title) values ('starter', 'boxing', 'No slug') $$, '23514', null, 'a starter plan needs a slug');

create temp table ids (name text primary key, v text);
grant all on ids to anon, authenticated;

-- A coach's program, for the checks that a starter path never opens a coach's private program.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
insert into ids select 'coach_program', public.create_program('Private Plan', 'boxing');
select public.save_program_draft((select v from ids where name = 'coach_program')::uuid, 'Private Plan', '', 4,
  jsonb_build_array(jsonb_build_object('week', 1, 'day', 1, 'title', 'Jab', 'items', '[]'::jsonb)));
select public.publish_program((select v from ids where name = 'coach_program')::uuid);
reset role;

-- Anyone sees a ready plan and its sessions; a plan that still uses a sample stays hidden.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select array_agg(slug order by slug) from public.starter_plans() where slug like '%-test'), array['boxing-basics-test'], 'a visitor sees only the ready plan');
select is((select title || '|' || weeks from public.starter_plans() where slug = 'boxing-basics-test'), 'Boxing Basics|4', 'with its title and length');
select is((select count(*)::int from public.program_sessions where version_id = '51000000-0000-0000-0000-000000000001'), 1, 'a visitor reads a starter plan''s sessions');
select is((select count(*)::int from public.session_items where session_id = '52000000-0000-0000-0000-000000000001'), 1, 'and its drills');
select is((select count(*)::int from public.program_versions where program_id = (select v from ids where name = 'coach_program')::uuid), 0, 'but never a coach''s private program');
select throws_ok($$ select public.start_starter('50000000-0000-0000-0000-000000000001') $$, '42501', null, 'a visitor cannot start a plan');
reset role;

-- A signed-up athlete starts the plan with no invite.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
insert into ids select 'ek', public.start_starter('50000000-0000-0000-0000-000000000001');
select ok((select invite_code is null and status = 'active' and start_date = public.india_today() from public.enrollments where id = (select v from ids where name = 'ek')::uuid),
  'Kabir starts Boxing Basics today, with no invite');
select is(public.start_starter('50000000-0000-0000-0000-000000000001')::text, (select v from ids where name = 'ek'), 'starting again returns the same enrollment');
select throws_ok(format($$ select public.start_starter(%L) $$, (select v from ids where name = 'coach_program')), '22023', 'not_starter', 'a coach''s program cannot be started by its id');
select throws_ok($$ select public.start_starter('50000000-0000-0000-0000-000000000002') $$, '22023', 'not_ready', 'a plan that uses a sample lesson cannot be started');
select is((select title from public.my_programs() where enrollment_id = (select v from ids where name = 'ek')::uuid), 'Boxing Basics', 'the plan is in his programs');
select lives_ok($$ select public.log_drill('52000000-0000-0000-0000-000000000001', public.india_today(), 1, 2, 4, 6, 'felt good') $$, 'and he logs day 1');
-- A starter plan has no invite, so join_program can never reach it.
select throws_ok(format($$ select public.program_invite(%L) $$, '50000000-0000-0000-0000-000000000001'), null, null, 'nobody can make an invite for a starter plan');
select is((select count(*)::int from public.enrollments where athlete_id = 'c0000000-0000-0000-0000-0000000000c2'), 1, 'he reads his own enrollment');

-- Someone who has not finished sign-up cannot start.
select set_config('request.jwt.claims', '{"sub":"f0000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
select throws_ok($$ select public.start_starter('50000000-0000-0000-0000-000000000001') $$, '22023', 'signup_unfinished', 'sign-up must be finished first');

-- Nobody else reads his training: not a coach, not the admin and reviewer, not another athlete.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select count(*)::int from public.session_logs where athlete_id = 'c0000000-0000-0000-0000-0000000000c2')
  + (select count(*)::int from public.item_logs)
  + (select count(*)::int from public.enrollments where athlete_id = 'c0000000-0000-0000-0000-0000000000c2'), 0, 'a coach reads none of his logs or enrollments');
select ok(not public.coach_can_read('c0000000-0000-0000-0000-0000000000c2') and not public.coach_reads_program('c0000000-0000-0000-0000-0000000000c2', '50000000-0000-0000-0000-000000000001'),
  'and the coach access rules say no');
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
select is((select count(*)::int from public.session_logs where athlete_id = 'c0000000-0000-0000-0000-0000000000c2')
  + (select count(*)::int from public.item_logs)
  + (select count(*)::int from public.enrollments where athlete_id = 'c0000000-0000-0000-0000-0000000000c2'), 0, 'nor does the admin and reviewer');
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-0000000000d2","role":"authenticated"}', true);
select is((select count(*)::int from public.session_logs where athlete_id = 'c0000000-0000-0000-0000-0000000000c2')
  + (select count(*)::int from public.enrollments where athlete_id = 'c0000000-0000-0000-0000-0000000000c2'), 0, 'nor another athlete');

-- He can leave, and start again later.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select public.leave_program((select v from ids where name = 'ek')::uuid);
select isnt(public.start_starter('50000000-0000-0000-0000-000000000001')::text, (select v from ids where name = 'ek'), 'after leaving, starting again makes a new enrollment');
reset role;

select * from finish();
rollback;
