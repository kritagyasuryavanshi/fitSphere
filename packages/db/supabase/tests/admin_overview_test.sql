-- The owner dashboard (/admin): totals, work that waits, and one row per coach. Admins only, and never a name or a log
-- of an athlete. Totals are compared with a baseline, so the test passes on a database that already has people.
begin;
select plan(17);

create function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

insert into auth.users (id, email, email_confirmed_at) values
  ('ad000000-0000-0000-0000-0000000000ad', 'ov-admin@t.test', now());
insert into public.user_roles (user_id, role) values ('ad000000-0000-0000-0000-0000000000ad', 'admin');
select pg_temp.as_user('ad000000-0000-0000-0000-0000000000ad');
create temp table before_rows as select * from public.admin_overview();

insert into auth.users (id, email, email_confirmed_at) values
  ('ad000000-0000-0000-0000-0000000000c1', 'ov-coach@t.test', now()),
  ('ad000000-0000-0000-0000-0000000000c2', 'ov-new-coach@t.test', now()),
  ('ad000000-0000-0000-0000-0000000000a1', 'ov-a1@t.test', now()),
  ('ad000000-0000-0000-0000-0000000000a2', 'ov-a2@t.test', now()),
  ('ad000000-0000-0000-0000-0000000000a3', 'ov-a3@t.test', now());
update public.profiles set display_name = 'Overview Coach' where id = 'ad000000-0000-0000-0000-0000000000c1';
-- a3 signed up long ago, so is in the total and not in the week.
update public.profiles set created_at = now() - interval '30 days' where id = 'ad000000-0000-0000-0000-0000000000a3';
update public.profiles set date_of_birth = '1995-01-01' where id = 'ad000000-0000-0000-0000-0000000000a1';
insert into public.user_roles (user_id, role) values
  ('ad000000-0000-0000-0000-0000000000c1', 'coach'), ('ad000000-0000-0000-0000-0000000000c2', 'coach');
-- One invited person finished step 1; one has not come yet.
insert into public.beta_invites (email) values ('ov-a1@t.test'), ('ov-nobody@t.test');

insert into public.programs (id, coach_id, category_id, title) values
  ('ad100000-0000-0000-0000-000000000001', 'ad000000-0000-0000-0000-0000000000c1', 'boxing', 'One'),
  ('ad100000-0000-0000-0000-000000000002', 'ad000000-0000-0000-0000-0000000000c1', 'boxing', 'Two');
-- a1 is in both programs and counts once. a3 left.
insert into public.enrollments (program_id, athlete_id, status, start_date, ended_at) values
  ('ad100000-0000-0000-0000-000000000001', 'ad000000-0000-0000-0000-0000000000a1', 'active', public.india_today() - 20, null),
  ('ad100000-0000-0000-0000-000000000002', 'ad000000-0000-0000-0000-0000000000a1', 'active', public.india_today() - 20, null),
  ('ad100000-0000-0000-0000-000000000001', 'ad000000-0000-0000-0000-0000000000a2', 'active', public.india_today() - 20, null),
  ('ad100000-0000-0000-0000-000000000001', 'ad000000-0000-0000-0000-0000000000a3', 'left', public.india_today() - 20, now());
-- a1 finished two sessions this week. a2 finished one 10 days ago and opened one today without finishing it.
insert into public.session_logs (athlete_id, program_id, on_date, category_id, completed_at) values
  ('ad000000-0000-0000-0000-0000000000a1', 'ad100000-0000-0000-0000-000000000001', public.india_today(), 'boxing', now()),
  ('ad000000-0000-0000-0000-0000000000a1', 'ad100000-0000-0000-0000-000000000002', public.india_today() - 6, 'boxing', now() - interval '6 days'),
  ('ad000000-0000-0000-0000-0000000000a2', 'ad100000-0000-0000-0000-000000000001', public.india_today() - 10, 'boxing', now() - interval '10 days'),
  ('ad000000-0000-0000-0000-0000000000a2', 'ad100000-0000-0000-0000-000000000001', public.india_today(), 'boxing', null);
insert into public.coach_applications (user_id, full_name, category_id, city, years_coaching) values
  ('ad000000-0000-0000-0000-0000000000a2', 'Applicant', 'boxing', 'Pune', 3);
insert into public.reports (reporter_id, target_kind, target_id, reason) values
  ('ad000000-0000-0000-0000-0000000000a1', 'coach', 'ad000000-0000-0000-0000-0000000000c1', 'other');

grant select on before_rows to authenticated;
set local role authenticated;

select is((select a.people - b.people from public.admin_overview() a, before_rows b), 5, 'everyone who signed up counts');
select is((select a.people_week - b.people_week from public.admin_overview() a, before_rows b), 4, 'an old sign-up is not in the week');
select is((select a.invites_waiting - b.invites_waiting from public.admin_overview() a, before_rows b), 1, 'an invite waits until the person starts sign-up');
select is((select a.trained_week - b.trained_week from public.admin_overview() a, before_rows b), 1, 'an athlete who trained twice counts once, an unfinished session does not count');
select is((select a.sessions_week - b.sessions_week from public.admin_overview() a, before_rows b), 2, 'finished sessions of the last 7 days');
select is((select a.coaches - b.coaches from public.admin_overview() a, before_rows b), 2, 'every coach counts');
select is((select a.coached - b.coached from public.admin_overview() a, before_rows b), 2, 'athletes in a coach program, each once, without those who left');
select is((select a.applications - b.applications from public.admin_overview() a, before_rows b), 1, 'a waiting application');
select is((select a.reports - b.reports from public.admin_overview() a, before_rows b), 1, 'an open report');

select is((select name || '|' || athletes || '|' || trained_week || '|' || sessions_week from public.admin_coaches() where id = 'ad000000-0000-0000-0000-0000000000c1'),
  'Overview Coach|2|1|2', 'a coach row: athletes, who trained, sessions');
select is((select sports from public.admin_coaches() where id = 'ad000000-0000-0000-0000-0000000000c1'), array['Boxing'], 'each sport once');
select is((select last_trained from public.admin_coaches() where id = 'ad000000-0000-0000-0000-0000000000c1'), public.india_today(), 'the last finished session');
select is((select athletes || '|' || sessions_week || '|' || cardinality(sports) || '|' || (last_trained is null) from public.admin_coaches() where id = 'ad000000-0000-0000-0000-0000000000c2'),
  '0|0|0|true', 'a new coach shows with zeros');

select pg_temp.as_user('ad000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select * from public.admin_overview() $$, '42501', null, 'a coach cannot read the totals');
select throws_ok($$ select * from public.admin_coaches() $$, '42501', null, 'a coach cannot read the other coaches');
set local role anon;
select throws_ok($$ select * from public.admin_overview() $$, '42501', null, 'a visitor cannot read the totals');
select throws_ok($$ select * from public.admin_coaches() $$, '42501', null, 'a visitor cannot read the coaches');

select * from finish();
rollback;
