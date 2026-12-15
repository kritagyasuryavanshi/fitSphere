-- A suspended coach loses access to every athlete, free programs included. Suspension freezes access, it does not
-- end free enrollments, so lifting it gives the access back.
begin;
select plan(22);

insert into auth.users (id, email, email_confirmed_at) values
  ('5c000000-0000-0000-0000-0000000000c1', 'sc-coach@t.test', now()),
  ('5c000000-0000-0000-0000-0000000000c2', 'sc-other@t.test', now()),
  ('5c000000-0000-0000-0000-0000000000a1', 'sc-athlete@t.test', now()),
  ('5c000000-0000-0000-0000-0000000000ad', 'sc-admin@t.test', now());
insert into public.user_roles (user_id, role) values
  ('5c000000-0000-0000-0000-0000000000c1', 'coach'), ('5c000000-0000-0000-0000-0000000000c2', 'coach'),
  ('5c000000-0000-0000-0000-0000000000ad', 'admin');
insert into public.coach_profiles (coach_id, headline, status, agreement_version) values
  ('5c000000-0000-0000-0000-0000000000c1', 'Boxing', 'live', public.current_coach_agreement()),
  ('5c000000-0000-0000-0000-0000000000c2', 'Gym', 'live', public.current_coach_agreement());
-- Free programs: no engagement behind either enrollment.
insert into public.programs (id, coach_id, category_id, title) values
  ('5d000000-0000-0000-0000-000000000001', '5c000000-0000-0000-0000-0000000000c1', 'boxing', 'Free boxing plan'),
  ('5d000000-0000-0000-0000-000000000002', '5c000000-0000-0000-0000-0000000000c2', 'gym', 'Free gym plan');
insert into public.enrollments (id, program_id, athlete_id, start_date, status) values
  ('5e000000-0000-0000-0000-000000000001', '5d000000-0000-0000-0000-000000000001', '5c000000-0000-0000-0000-0000000000a1', current_date, 'active'),
  ('5e000000-0000-0000-0000-000000000002', '5d000000-0000-0000-0000-000000000002', '5c000000-0000-0000-0000-0000000000a1', current_date, 'active');
insert into public.session_logs (athlete_id, program_id, on_date, category_id, title) values
  ('5c000000-0000-0000-0000-0000000000a1', '5d000000-0000-0000-0000-000000000001', current_date, 'boxing', 'Jab day'),
  ('5c000000-0000-0000-0000-0000000000a1', '5d000000-0000-0000-0000-000000000002', current_date, 'gym', 'Legs');
insert into public.body_metrics (user_id, weight_kg) values ('5c000000-0000-0000-0000-0000000000a1', 70);
insert into public.athlete_basics (user_id, days_per_week) values ('5c000000-0000-0000-0000-0000000000a1', 3);

create function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.sees() returns text language sql as $$
  select concat_ws(',',
    (select count(*) from public.profiles where id = '5c000000-0000-0000-0000-0000000000a1'),
    (select count(*) from public.athlete_basics where user_id = '5c000000-0000-0000-0000-0000000000a1'),
    (select count(*) from public.body_metrics where user_id = '5c000000-0000-0000-0000-0000000000a1'),
    (select count(*) from public.session_logs where athlete_id = '5c000000-0000-0000-0000-0000000000a1'),
    (select count(*) from public.enrollments where athlete_id = '5c000000-0000-0000-0000-0000000000a1'));
$$;
set local role authenticated;

-- Before: the coach sees their athlete (profile, basics, body, their own program's log, the enrollment).
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000c1');
select is(pg_temp.sees(), '1,1,1,1,1', 'a live coach sees their free-program athlete');
select is(public.coach_can_read('5c000000-0000-0000-0000-0000000000a1'), true, 'coach_can_read is true');
select is(public.coach_reads_body('5c000000-0000-0000-0000-0000000000a1'), true, 'coach_reads_body is true');
select is((select count(*)::int from public.program_members('5d000000-0000-0000-0000-000000000001')), 1, 'the member list shows the athlete');

-- Suspended.
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000ad');
select lives_ok($$ select public.admin_suspend_coach('5c000000-0000-0000-0000-0000000000c1', 'Unsafe advice') $$, 'the admin suspends the coach');
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000c1');
select is(pg_temp.sees(), '0,0,0,0,0', 'a suspended coach sees nothing of the athlete');
select is(public.coach_can_read('5c000000-0000-0000-0000-0000000000a1'), false, 'coach_can_read is false');
select is(public.coach_reads_body('5c000000-0000-0000-0000-0000000000a1'), false, 'coach_reads_body is false');
select is(public.coach_reads_program('5c000000-0000-0000-0000-0000000000a1', '5d000000-0000-0000-0000-000000000001'), false, 'coach_reads_program is false');
select is((select count(*)::int from public.program_members('5d000000-0000-0000-0000-000000000001')), 0, 'the member list is empty, so the invite page still loads');
select throws_ok($$ select public.give_feedback('5e000000-0000-0000-0000-000000000001', 'Good work') $$, '42501', null, 'feedback cannot be sent');
select is((select status::text from public.enrollments where id = '5e000000-0000-0000-0000-000000000001'), null, 'the coach cannot read the enrollment');
reset role;
select is((select status::text from public.enrollments where id = '5e000000-0000-0000-0000-000000000001'), 'active', 'the free enrollment itself stays active');
set local role authenticated;

-- Other people are untouched.
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000c2');
select is(pg_temp.sees(), '1,1,1,1,1', 'another coach of the same athlete still sees them');
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.session_logs where athlete_id = '5c000000-0000-0000-0000-0000000000a1'), 2, 'the athlete still sees all their own logs');
select is((select count(*)::int from public.enrollments where athlete_id = '5c000000-0000-0000-0000-0000000000a1'), 2, 'and both their enrollments');
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000c1');
select is((select count(*)::int from public.programs where coach_id = '5c000000-0000-0000-0000-0000000000c1'), 1, 'the suspended coach still sees their own program');

-- Unsuspended: access comes back.
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000ad');
select lives_ok($$ select public.admin_unsuspend_coach('5c000000-0000-0000-0000-0000000000c1') $$, 'the admin lifts the suspension');
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000c1');
select is(pg_temp.sees(), '1,1,1,1,1', 'the coach sees the athlete again');
select is((select count(*)::int from public.program_members('5d000000-0000-0000-0000-000000000001')), 1, 'and the member list');
select lives_ok($$ select public.give_feedback('5e000000-0000-0000-0000-000000000001', 'Good work') $$, 'and can send feedback');

-- A coach with no marketplace profile is not treated as suspended.
reset role;
delete from public.coach_profiles where coach_id = '5c000000-0000-0000-0000-0000000000c2';
set local role authenticated;
select pg_temp.as_user('5c000000-0000-0000-0000-0000000000c2');
select is(public.coach_can_read('5c000000-0000-0000-0000-0000000000a1'), true, 'a coach without a profile keeps access');

select * from finish();
rollback;
