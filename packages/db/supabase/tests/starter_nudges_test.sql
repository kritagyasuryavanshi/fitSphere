-- New-user path M6: starter plan reminders on plan days 2 and 4 (20270108000000_starter_nudges.sql).
begin;
select plan(7);

insert into auth.users (id, email, email_confirmed_at) values
  ('b8000000-0000-0000-0000-0000000000a1', 'nudge-on@t.test', now()),
  ('b8000000-0000-0000-0000-0000000000a2', 'nudge-off@t.test', now());
update public.profiles set date_of_birth = '1995-01-01' where id::text like 'b8000000%';
insert into public.email_prefs (user_id, session_reminder) values ('b8000000-0000-0000-0000-0000000000a1', true)
  on conflict (user_id) do update set session_reminder = true;

-- Both started Boxing Basics yesterday, so today is plan day 2 and tomorrow is week 1 day 3.
insert into public.enrollments (program_id, athlete_id, start_date)
  select p.id, u.id, public.india_today() - 1 from public.programs p, (values ('b8000000-0000-0000-0000-0000000000a1'::uuid), ('b8000000-0000-0000-0000-0000000000a2'::uuid)) u(id)
  where p.slug = 'boxing-basics';

select is(public.queue_starter_nudges(), 1, 'one reminder on day 2, for the athlete who turned reminders on');
select is((select data->>'what' from public.email_outbox where user_id = 'b8000000-0000-0000-0000-0000000000a1' and template = 'starter_nudge'), 'Moving in stance',
  'it names tomorrow''s session');
select is(public.queue_starter_nudges(), 0, 'running the job again sends nothing more');
select is_empty($$ select 1 from public.email_outbox where user_id = 'b8000000-0000-0000-0000-0000000000a2' $$, 'reminders off: no email');

-- Day 3 is a session day: no nudge.
update public.enrollments set start_date = public.india_today() - 2 where athlete_id::text like 'b8000000%';
delete from public.email_outbox where template = 'starter_nudge';
select is(public.queue_starter_nudges(), 0, 'no reminder on day 3');

-- Turning reminders off later stops what was already queued (email_wanted).
update public.enrollments set start_date = public.india_today() - 3 where athlete_id::text like 'b8000000%';
select is(public.queue_starter_nudges(), 1, 'a reminder on day 4');
update public.email_prefs set session_reminder = false where user_id = 'b8000000-0000-0000-0000-0000000000a1';
select is_empty($$ select 1 from public.claim_emails(array['starter_nudge']) $$, 'switched off: the queued reminder is not sent');

select * from finish();
rollback;
