-- The owner dashboard (/admin). Two reads for admins only: totals with the work that waits, and one row per coach.
-- Both return counts and the coach's own name, never an athlete's name, log or health data. "Week" is the last 7 days
-- in India, today included. Nothing is written.

create function public.admin_overview()
returns table (
  people int, people_week int, invites_waiting int, trained_week int, sessions_week int, coaches int, coached int,
  applications int, credentials int, lessons int, reports int, money_issues int, payouts_due int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  since timestamptz := (public.india_today() - 6)::timestamp at time zone 'Asia/Kolkata';
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query select
    (select count(*)::int from public.profiles),
    (select count(*)::int from public.profiles p where p.created_at >= since),
    -- Invited, and has not given a date of birth (step 1, where the invite is checked).
    (select count(*)::int from public.beta_invites b where not exists (
      select 1 from auth.users u join public.profiles p on p.id = u.id where lower(u.email) = b.email and p.date_of_birth is not null)),
    -- shortcut: reads every log; index session_logs (completed_at) past about 100,000 logs.
    (select count(distinct l.athlete_id)::int from public.session_logs l where l.completed_at >= since),
    (select count(*)::int from public.session_logs l where l.completed_at >= since),
    (select count(*)::int from public.user_roles r where r.role = 'coach'),
    (select count(distinct e.athlete_id)::int from public.enrollments e join public.programs g on g.id = e.program_id
      where e.status = 'active' and g.coach_id is not null),
    (select count(*)::int from public.coach_applications a where a.status = 'pending'),
    (select count(*)::int from public.admin_pending_credentials()),
    -- The same rows as the Waiting tab of /review.
    (select count(*)::int from public.content_items i where i.status = 'in_review' and not i.is_sample),
    (select count(*)::int from public.reports r where r.status = 'open'),
    (select count(*)::int from public.admin_money_issues()),
    (select count(*)::int from public.admin_payouts_due());
end;
$$;

create function public.admin_coaches()
returns table (id uuid, name text, sports text[], athletes int, trained_week int, sessions_week int, last_trained date, suspended boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  since timestamptz := (public.india_today() - 6)::timestamp at time zone 'Asia/Kolkata';
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
  select p.id, p.display_name,
    coalesce((select array_agg(distinct c.name) from public.programs g join public.categories c on c.id = g.category_id where g.coach_id = p.id), '{}'),
    (select count(distinct e.athlete_id)::int from public.enrollments e join public.programs g on g.id = e.program_id
      where g.coach_id = p.id and e.status = 'active'),
    coalesce(t.trained, 0), coalesce(t.sessions, 0), t.last_day,
    exists (select 1 from public.coach_profiles cp where cp.coach_id = p.id and cp.status = 'suspended')
  from public.user_roles r
  join public.profiles p on p.id = r.user_id
  left join lateral (
    select count(distinct l.athlete_id) filter (where l.completed_at >= since)::int as trained,
      count(*) filter (where l.completed_at >= since)::int as sessions,
      (max(l.completed_at) at time zone 'Asia/Kolkata')::date as last_day
    from public.session_logs l join public.programs g on g.id = l.program_id
    where g.coach_id = p.id and l.completed_at is not null
  ) t on true
  where r.role = 'coach'
  order by 4 desc, p.display_name, p.id
  -- shortcut: the first 200 coaches; add paging when there are more.
  limit 200;
end;
$$;

revoke all on function public.admin_overview(), public.admin_coaches() from public, anon;
grant execute on function public.admin_overview(), public.admin_coaches() to authenticated;
