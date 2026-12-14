-- 1. A coach's invite link lets a new person past the beta invite gate, so the owner need not invite each athlete.
-- 2. copy_program gives a coach an independent draft of one of their programs.

-- complete_about_you as in 20261224000000_invite_gate.sql, plus invite_code. Dropped first: with both versions a call
-- without the code would be ambiguous. Callers that send no code work as before.
drop function public.complete_about_you(text, date, text[]);
create function public.complete_about_you(first_name text, birth_date date, sports text[], invite_code text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  name text := btrim(first_name);
  saved_dob date;
  link_program uuid;
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if birth_date is null then
    raise exception 'dob_required' using errcode = '22023';
  end if;
  if birth_date > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'dob_in_future' using errcode = '22023';
  end if;
  -- The beta is 18+. A refused under-18 keeps nothing, because this runs before any write.
  if birth_date > ((now() at time zone 'Asia/Kolkata')::date - interval '18 years')::date then
    raise exception 'under_18' using errcode = '22023';
  end if;

  select date_of_birth into saved_dob from public.profiles where id = uid for update;
  if not found then
    raise exception 'no_profile' using errcode = '42501';
  end if;
  -- The invite gate (M6-15). Someone who already passed step 1 is never locked out by it.
  if saved_dob is null
     and not coalesce((select signups_open from public.app_settings), false)
     and not exists (select 1 from public.beta_invites b join auth.users u on b.email = lower(u.email) where u.id = uid) then
    -- A coach's active invite link also opens the gate, while the program is published and its owner is a coach in good
    -- standing. Signing up does not join the program; the person does that on the invite page.
    select g.id into link_program
    from public.invites i join public.programs g on g.id = i.program_id
    where i.code = complete_about_you.invite_code and i.revoked_at is null and public.program_is_published(g.id)
      and exists (select 1 from public.user_roles r where r.user_id = g.coach_id and r.role = 'coach')
      and not exists (select 1 from public.coach_profiles c where c.coach_id = g.coach_id and c.status = 'suspended')
    for share of i;
    if link_program is null then
      raise exception 'not_invited' using errcode = '42501';
    end if;
    -- A leaked link admits 50 new accounts a day at most; the coach can reset it.
    perform pg_advisory_xact_lock(hashtext('signup_by_link:' || link_program::text));
    if (select count(*) from public.audit_log a where a.action = 'signup_by_link' and a.details ->> 'program' = link_program::text
        and a.created_at > now() - interval '1 day') >= 50 then
      raise exception 'link_daily_limit' using errcode = '22023';
    end if;
  end if;
  -- "We ask this once": the first date stands.
  if saved_dob is not null and saved_dob <> birth_date then
    raise exception 'dob_locked' using errcode = '22023';
  end if;

  if name = '' or name is null then
    raise exception 'name_required' using errcode = '22023';
  end if;
  if coalesce(cardinality(sports), 0) = 0 then
    raise exception 'sport_required' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(sports) s where s is null or s not in (select id from public.categories where is_live)) then
    raise exception 'unknown_sport' using errcode = '22023';
  end if;

  update public.profiles set display_name = left(name, 80), date_of_birth = birth_date where id = uid;
  -- Keep the rows (and their answers) of sports still chosen; add new ones; drop the rest.
  delete from public.athlete_prefs where user_id = uid and category_id <> all (sports);
  insert into public.athlete_prefs (user_id, category_id) select distinct uid, s from unnest(sports) s
  on conflict (user_id, category_id) do nothing;
  if link_program is not null then
    insert into public.audit_log (actor_id, action, target_id, details) values (uid, 'signup_by_link', uid, jsonb_build_object('program', link_program));
  end if;
end;
$$;
revoke all on function public.complete_about_you(text, date, text[], text) from public, anon;
grant execute on function public.complete_about_you(text, date, text[], text) to authenticated;
create index audit_log_signup_by_link_idx on public.audit_log ((details ->> 'program'), created_at) where action = 'signup_by_link';

-- Copies the draft, so the coach's latest edits come along. A drill that left the library is copied too; the builder
-- marks it for removal, as in the original. Athletes, invite links and published versions are not copied.
create function public.copy_program(program uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  draft uuid := public.own_draft(program);
  new_program uuid;
  new_draft uuid;
  s record;
  copy uuid;
begin
  insert into public.programs (coach_id, category_id, title, summary, weeks)
    select coach_id, category_id, rtrim(left(title, 113)) || ' (copy)', summary, weeks from public.programs where id = program
    returning id into new_program;
  insert into public.program_versions (program_id, version) values (new_program, 1) returning id into new_draft;
  for s in select * from public.program_sessions where version_id = draft order by position loop
    insert into public.program_sessions (version_id, week, day, position, title) values (new_draft, s.week, s.day, s.position, s.title) returning id into copy;
    insert into public.session_items (session_id, position, item_id, type, prescription, cue)
      select copy, position, item_id, type, prescription, cue from public.session_items where session_id = s.id;
  end loop;
  return new_program;
end;
$$;
revoke all on function public.copy_program(uuid) from public, anon;
grant execute on function public.copy_program(uuid) to authenticated;
