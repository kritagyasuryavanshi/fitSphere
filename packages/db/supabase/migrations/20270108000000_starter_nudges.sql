-- New-user path M6 (docs/plans/new-user-path.md, section 7, idea 7): a reminder email on plan days 2 and 4 of a
-- FitSphere starter plan, naming the next day's session. It follows the athlete's session-reminder switch (off by
-- default), both when queued and when sent.

create or replace function public.email_wanted(person uuid, template text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case template
    when 'coach_feedback' then coalesce((select p.coach_feedback from public.email_prefs p where p.user_id = person), true)
    when 'new_lesson' then coalesce((select p.new_lesson from public.email_prefs p where p.user_id = person), true)
    when 'session_reminder' then coalesce((select p.session_reminder from public.email_prefs p where p.user_id = person), false)
    when 'starter_nudge' then coalesce((select p.session_reminder from public.email_prefs p where p.user_id = person), false)
    else true
  end;
$$;

create function public.queue_starter_nudges()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := public.india_today();
  n int := 0;
  r record;
begin
  -- One run at a time, so two overlapping cron calls cannot both queue the same email (Codex review).
  perform pg_advisory_xact_lock(hashtext('queue_starter_nudges'));
  for r in
    -- One email per athlete, naming every starter plan's session tomorrow.
    select e.athlete_id, string_agg(distinct v.title, ' and ') as plan, string_agg(distinct coalesce(nullif(s.title, ''), v.title), ' and ') as what
    from public.enrollments e
    join public.programs p on p.id = e.program_id and p.kind = 'starter'
    join public.program_versions v on v.id = public.version_in_effect(e.program_id, today)
    -- Tomorrow's sessions: plan day 3 or day 5.
    join public.program_sessions s on s.version_id = v.id and s.week = 1 and s.day = (today - e.start_date) + 2
    where e.status = 'active' and today - e.start_date in (1, 3)
      and public.email_wanted(e.athlete_id, 'starter_nudge')
      and not exists (select 1 from public.email_outbox o
        where o.user_id = e.athlete_id and o.template = 'starter_nudge' and o.created_at >= (today::timestamp at time zone 'Asia/Kolkata'))
    group by e.athlete_id
  loop
    insert into public.email_outbox (user_id, to_email, template, data)
    select r.athlete_id, u.email, 'starter_nudge', jsonb_build_object('what', r.what, 'plan', r.plan)
    from auth.users u where u.id = r.athlete_id and u.email is not null;
    if found then n := n + 1; end if;
  end loop;
  return n;
end;
$$;
revoke execute on function public.queue_starter_nudges() from public, anon, authenticated;
grant execute on function public.queue_starter_nudges() to service_role;
