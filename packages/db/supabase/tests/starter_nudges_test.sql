-- New-user path M6: starter plan reminders on plan days 2 and 4 (20270108000000_starter_nudges.sql).
begin;
select plan(8);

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

-- A second starter plan started the same day must not mean a second email (Codex review).
insert into public.programs (kind, slug, category_id, title, summary, weeks) values ('starter', 'nudge-second', 'boxing', 'Second plan', '', 1);
insert into public.program_versions (program_id, version, published_at, effective_from, title, summary, weeks)
  select id, 1, now(), public.india_today() - 7, 'Second plan', '', 1 from public.programs where slug = 'nudge-second';
insert into public.program_sessions (version_id, week, day, position, title)
  select v.id, 1, 3, 1, 'Second day 3' from public.program_versions v join public.programs p on p.id = v.program_id where p.slug = 'nudge-second';
insert into public.enrollments (program_id, athlete_id, start_date)
  select id, 'b8000000-0000-0000-0000-0000000000a1', public.india_today() - 1 from public.programs where slug = 'nudge-second';

select is(public.queue_starter_nudges(), 1, 'one reminder on day 2, for the athlete who turned reminders on');
select is((select count(*)::int from public.email_outbox where user_id = 'b8000000-0000-0000-0000-0000000000a1' and template = 'starter_nudge'), 1, 'one email even with two starter plans');
select is((select data->>'what' from public.email_outbox where user_id = 'b8000000-0000-0000-0000-0000000000a1' and template = 'starter_nudge'), 'Moving in stance and Second day 3',
  'it names tomorrow''s sessions');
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
