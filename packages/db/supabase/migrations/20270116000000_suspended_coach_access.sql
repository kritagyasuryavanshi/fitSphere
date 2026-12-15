-- A suspended coach loses access to every athlete, free programs included. Before this, suspension ended paid
-- coaching only, so a coach kept reading free-program athletes' logs, profile and body data.
-- Suspension freezes access: free enrollments stay active, so lifting the suspension gives the access back.
-- The coach still sees their own programs, earnings and history; only reads of athletes are closed.

-- True unless the caller's coach profile is suspended. A coach with no marketplace profile cannot be suspended.
create function public.coach_not_suspended()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.coach_profiles where coach_id = auth.uid() and status = 'suspended');
$$;
revoke execute on function public.coach_not_suspended() from public, anon;
grant execute on function public.coach_not_suspended() to authenticated;

create or replace function public.coach_can_read(athlete uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('coach') and public.coach_not_suspended() and (
    exists (
      select 1 from public.enrollments e join public.programs p on p.id = e.program_id
      where e.athlete_id = athlete and e.status = 'active' and p.coach_id = auth.uid()
        and (e.engagement_id is null or exists (
          select 1 from public.engagements g where g.id = e.engagement_id and public.engagement_opens(g)))
    )
    or exists (
      select 1 from public.engagements g
      where g.athlete_id = athlete and g.coach_id = auth.uid() and public.engagement_opens(g)
    )
  );
$$;

create or replace function public.coach_reads_program(athlete uuid, program uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('coach') and public.coach_not_suspended() and exists (
    select 1 from public.enrollments e join public.programs p on p.id = e.program_id
    where e.athlete_id = athlete and e.program_id = program and e.status = 'active' and p.coach_id = auth.uid()
      and (e.engagement_id is null or exists (
        select 1 from public.engagements g where g.id = e.engagement_id and public.engagement_opens(g)))
  );
$$;

create or replace function public.coach_reads_body(athlete uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('coach') and public.coach_not_suspended() and exists (
    select 1 from public.enrollments e join public.programs p on p.id = e.program_id
    where e.athlete_id = athlete and e.status = 'active' and p.coach_id = auth.uid() and e.engagement_id is null
  );
$$;

create or replace function public.program_members(program uuid)
returns table (enrollment_id uuid, athlete_id uuid, display_name text, joined_at timestamptz, status public.enrollment_status)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.owns_program(program) or not public.has_role('coach') then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  -- Empty, not an error, so the coach's invite and member pages still load.
  if not public.coach_not_suspended() then
    return;
  end if;
  return query
    select e.id, e.athlete_id, p.display_name, e.joined_at, e.status
    from public.enrollments e join public.profiles p on p.id = e.athlete_id
    where e.program_id = program and e.status = 'active' order by e.joined_at desc;
end;
$$;

alter policy enrollments_select_coach on public.enrollments
  using (status = 'active' and public.owns_program(program_id) and public.has_role('coach') and public.coach_not_suspended());
