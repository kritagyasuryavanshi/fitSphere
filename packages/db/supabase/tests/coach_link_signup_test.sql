-- A coach's invite link lets a new person past the invite gate (decision-coach-link-signup), and copy_program gives a
-- coach an independent draft of their own program.
begin;
select plan(26);

insert into auth.users (id, email, email_confirmed_at)
select ('1f000000-0000-0000-0000-0000000000' || n)::uuid, 'link-' || n || '@t.test', now()
from unnest(array['c1', 'c2', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']) n;
insert into public.user_roles (user_id, role) values ('1f000000-0000-0000-0000-0000000000c1', 'coach'), ('1f000000-0000-0000-0000-0000000000c2', 'coach');
update public.app_settings set signups_open = false;

insert into public.programs (id, coach_id, category_id, title, summary, weeks) values
  ('1f100000-0000-0000-0000-000000000001', '1f000000-0000-0000-0000-0000000000c1', 'boxing', 'Fight plan', 'Six hard weeks', 6),
  ('1f100000-0000-0000-0000-000000000002', '1f000000-0000-0000-0000-0000000000c1', 'boxing', 'Not ready', '', 4);
insert into public.program_versions (id, program_id, version, published_at, effective_from, title, summary, weeks) values
  ('1f200000-0000-0000-0000-000000000001', '1f100000-0000-0000-0000-000000000001', 1, now(), public.india_today(), 'Fight plan', '', 6);
insert into public.program_versions (id, program_id, version) values
  ('1f200000-0000-0000-0000-000000000002', '1f100000-0000-0000-0000-000000000001', 2),
  ('1f200000-0000-0000-0000-000000000003', '1f100000-0000-0000-0000-000000000002', 1);
insert into public.program_sessions (id, version_id, week, day, position, title) values
  ('1f300000-0000-0000-0000-000000000001', '1f200000-0000-0000-0000-000000000002', 1, 1, 1, 'Jab day'),
  ('1f300000-0000-0000-0000-000000000002', '1f200000-0000-0000-0000-000000000002', 2, 3, 2, 'Rest');
insert into public.session_items (session_id, position, item_id, type, prescription, cue)
select '1f300000-0000-0000-0000-000000000001', 1, id, 'sets', '{"sets":3,"reps":10}', 'Hands up' from public.content_items where status = 'published' order by slug limit 1;
insert into public.invites (code, program_id, revoked_at) values
  (repeat('a', 32), '1f100000-0000-0000-0000-000000000001', null),
  (repeat('b', 32), '1f100000-0000-0000-0000-000000000001', now()),
  (repeat('c', 32), '1f100000-0000-0000-0000-000000000002', null);

create function pg_temp.as_user(n text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '1f000000-0000-0000-0000-0000000000' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.join_step1(code text, dob date default '1990-05-05') returns void language sql as $$
  select public.complete_about_you('Sam', dob, array['boxing'], code);
$$;
set local role authenticated;

-- Links that must not open the gate.
select pg_temp.as_user('a1');
select throws_ok($$ select pg_temp.join_step1(null) $$, '42501', 'not_invited', 'no link, no invite: refused');
select throws_ok($$ select public.complete_about_you('Sam', '1990-05-05', array['boxing']) $$, '42501', 'not_invited', 'the old call without a link still works, and is still gated');
select throws_ok($$ select pg_temp.join_step1(repeat('0', 32)) $$, '42501', 'not_invited', 'a made-up code is refused');
select throws_ok($$ select pg_temp.join_step1(repeat('b', 32)) $$, '42501', 'not_invited', 'a reset link is refused');
select throws_ok($$ select pg_temp.join_step1(repeat('c', 32)) $$, '42501', 'not_invited', 'a link to a program that is not published is refused');
select throws_ok($$ select pg_temp.join_step1(repeat('a', 32), public.india_today() - 6000) $$, '22023', 'under_18', 'the 18+ rule holds with a link');
select is((select date_of_birth from public.profiles where id = '1f000000-0000-0000-0000-0000000000a1'), null, 'the refusals saved nothing');

-- The link that opens it.
select lives_ok($$ select pg_temp.join_step1(repeat('a', 32)) $$, 'an active link of a published program lets a new person in');
select is((select date_of_birth from public.profiles where id = '1f000000-0000-0000-0000-0000000000a1'), '1990-05-05', 'and step 1 is saved');
select is((select count(*)::int from public.enrollments where athlete_id = '1f000000-0000-0000-0000-0000000000a1'), 0, 'signing up does not join the program: that stays their choice');
select lives_ok($$ select pg_temp.join_step1(repeat('0', 32)) $$, 'someone past step 1 is never locked out');
reset role;
select is((select count(*)::int || '|' || min(target_id::text) || '|' || min(details ->> 'program') from public.audit_log where action = 'signup_by_link' and details ->> 'program' = '1f100000-0000-0000-0000-000000000001'),
  '1|1f000000-0000-0000-0000-0000000000a1|1f100000-0000-0000-0000-000000000001', 'audited once, by id and without an email');

-- A coach who lost the role, or is suspended, admits nobody.
delete from public.user_roles where user_id = '1f000000-0000-0000-0000-0000000000c1' and role = 'coach';
set local role authenticated;
select pg_temp.as_user('a2');
select throws_ok($$ select pg_temp.join_step1(repeat('a', 32)) $$, '42501', 'not_invited', 'a link of someone who is no longer a coach is refused');
reset role;
insert into public.user_roles (user_id, role) values ('1f000000-0000-0000-0000-0000000000c1', 'coach');
insert into public.coach_profiles (coach_id, status) values ('1f000000-0000-0000-0000-0000000000c1', 'suspended');
set local role authenticated;
select throws_ok($$ select pg_temp.join_step1(repeat('a', 32)) $$, '42501', 'not_invited', 'a link of a suspended coach is refused');
reset role;
delete from public.coach_profiles where coach_id = '1f000000-0000-0000-0000-0000000000c1';

-- A leaked link: 50 new accounts a day for one program, then it waits for tomorrow.
insert into public.audit_log (actor_id, action, target_id, details)
select null, 'signup_by_link', gen_random_uuid(), jsonb_build_object('program', '1f100000-0000-0000-0000-000000000001') from generate_series(1, 49);
set local role authenticated;
select throws_ok($$ select pg_temp.join_step1(repeat('a', 32)) $$, '22023', 'link_daily_limit', 'the 51st sign-up in a day is refused');
reset role;
update public.audit_log set created_at = now() - interval '25 hours' where action = 'signup_by_link';
set local role authenticated;
select lives_ok($$ select pg_temp.join_step1(repeat('a', 32)) $$, 'and works again a day later');

-- copy_program.
select pg_temp.as_user('c2');
select throws_ok($$ select public.copy_program('1f100000-0000-0000-0000-000000000001') $$, '42501', 'not_owner', 'another coach cannot copy it');
select pg_temp.as_user('a1');
select throws_ok($$ select public.copy_program('1f100000-0000-0000-0000-000000000001') $$, '42501', null, 'an athlete cannot copy it');
select pg_temp.as_user('c1');
select lives_ok($$ select set_config('t.copy', public.copy_program('1f100000-0000-0000-0000-000000000001')::text, true) $$, 'the coach copies their program');
select is((select title || '|' || summary || '|' || weeks || '|' || category_id from public.programs where id = current_setting('t.copy')::uuid),
  'Fight plan (copy)|Six hard weeks|6|boxing', 'name, summary, length and sport');
select is((select string_agg(version || ':' || coalesce(published_at::text, 'draft'), ',') from public.program_versions where program_id = current_setting('t.copy')::uuid), '1:draft', 'one draft, not published');
select is((select string_agg(s.week || '/' || s.day || '/' || s.position || '/' || s.title, ',' order by s.position) from public.program_sessions s join public.program_versions v on v.id = s.version_id where v.program_id = current_setting('t.copy')::uuid),
  '1/1/1/Jab day,2/3/2/Rest', 'every session, an empty one too');
select is((select string_agg(i.prescription::text || i.cue, ',') from public.session_items i join public.program_sessions s on s.id = i.session_id join public.program_versions v on v.id = s.version_id where v.program_id = current_setting('t.copy')::uuid),
  '{"reps": 10, "sets": 3}Hands up', 'every exercise with its numbers and cue');
select is((select count(*)::int from public.program_sessions where version_id = '1f200000-0000-0000-0000-000000000002'), 2, 'the original keeps its sessions');
reset role;
select is((select count(*)::int from public.invites where program_id = current_setting('t.copy')::uuid), 0, 'the copy has no invite link yet');
update public.programs set title = repeat('x', 120) where id = '1f100000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('t.long', public.copy_program('1f100000-0000-0000-0000-000000000001')::text, true);
select is((select char_length(title) from public.programs where id = current_setting('t.long')::uuid), 120, 'a long name is cut to fit');

select * from finish();
rollback;
