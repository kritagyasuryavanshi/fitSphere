-- New-user path M1 (docs/plans/new-user-path.md): FitSphere starter plans. A beginner with no coach starts a free plan
-- without an invite, and trains with the same Today, player, logging and progress pages as a coach's athlete.
--
-- A starter plan has no coach (coach_id null), never a FitSphere "house" account. Every coach access rule checks
-- coach_id = auth.uid(), which is never true for null, so no account at all reads a starter athlete's training.

alter table public.programs
  add column kind text not null default 'coach' check (kind in ('coach', 'starter')),
  add column slug text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add constraint programs_starter_no_coach check (kind = 'coach' or coach_id is null),
  add constraint programs_starter_slug check ((kind = 'starter') = (slug is not null));

create function public.program_is_starter(program uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.programs where id = program and kind = 'starter');
$$;

-- A plan is ready when its version in effect today has drills, and every one is a published, reviewed lesson. Until
-- the owner approves its lessons, the plan neither shows nor starts.
create function public.starter_ready(program uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with v as (select public.version_in_effect(program, public.india_today()) as id)
  select public.program_is_starter(program) and exists (
      select 1 from public.session_items si join public.program_sessions s on s.id = si.session_id where s.version_id = (select id from v)
    ) and not exists (
      select 1 from public.session_items si
      join public.program_sessions s on s.id = si.session_id
      join public.content_items i on i.id = si.item_id
      where s.version_id = (select id from v) and (i.status <> 'published' or i.is_sample)
    );
$$;

-- Plan content is public: anyone reads a starter plan's published versions, and through them its sessions and drills
-- (their policies follow the version). Training logs stay with the athlete.
create policy program_versions_select_starter on public.program_versions for select to anon, authenticated
  using (published_at is not null and public.program_is_starter(program_id));

-- The /start page: every ready plan, as in effect today.
create function public.starter_plans()
returns table (program_id uuid, slug text, category_id text, version_id uuid, title text, summary text, weeks smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.slug, p.category_id, v.id, v.title, v.summary, v.weeks
  from public.programs p
  join public.program_versions v on v.id = public.version_in_effect(p.id, public.india_today())
  where p.kind = 'starter' and public.starter_ready(p.id)
  order by p.category_id, p.slug;
$$;

-- Start a plan with no invite. The kind check matters most: without it, anyone could join a coach's private program
-- by its id. join_program cannot reach a starter plan, because it has no coach and so no invite.
create function public.start_starter(program uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_step1();
  e uuid;
begin
  if not public.program_is_starter(program) then
    raise exception 'not_starter' using errcode = '22023';
  end if;
  -- Sign-up is finished after step 2, the same rule as join_program.
  if not exists (select 1 from public.athlete_basics where user_id = uid) then
    raise exception 'signup_unfinished' using errcode = '22023';
  end if;
  if not public.has_role('athlete') then
    raise exception 'not_athlete' using errcode = '42501';
  end if;
  if not public.starter_ready(program) then
    raise exception 'not_ready' using errcode = '22023';
  end if;
  select id into e from public.enrollments where program_id = program and athlete_id = uid and status = 'active';
  if e is null then
    insert into public.enrollments (program_id, athlete_id, invite_code, start_date)
    values (program, uid, null, public.india_today())
    on conflict do nothing returning id into e;
    -- A start running at the same moment won; return its row.
    if e is null then
      select id into e from public.enrollments where program_id = program and athlete_id = uid and status = 'active';
    end if;
  end if;
  return e;
end;
$$;

revoke execute on function public.program_is_starter(uuid), public.starter_ready(uuid), public.starter_plans(), public.start_starter(uuid) from public;
grant execute on function public.program_is_starter(uuid), public.starter_ready(uuid), public.starter_plans() to anon, authenticated;
grant execute on function public.start_starter(uuid) to authenticated;
