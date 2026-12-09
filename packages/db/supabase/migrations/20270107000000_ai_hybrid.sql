-- New-user path M5 (docs/plans/new-user-path.md, section 3): the hybrid "Ask for help" guide.
-- New answer kinds, 5 questions a day per person (D5), and a global daily cap under the Gemini free-tier quota.

alter table public.ai_questions drop constraint ai_questions_kind_check;
alter table public.ai_questions add constraint ai_questions_kind_check
  check (kind in ('answer', 'no_source', 'referral', 'refused', 'unavailable', 'general', 'ed_referral', 'off_topic'));

create or replace function public.ai_daily_limit()
returns int
language sql
immutable
set search_path = ''
as $$
  select 5;
$$;

-- Questions for everyone per India day. shortcut: a fixed number well under the free-tier quota; the owner checks the
-- quota in the Google console and changes this with a migration.
create function public.ai_global_daily_cap()
returns int
language sql
immutable
set search_path = ''
as $$
  select 200;
$$;
revoke all on function public.ai_global_daily_cap() from public;
grant execute on function public.ai_global_daily_cap() to service_role;

create or replace function public.reserve_ai_question(question text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  q text := btrim(coalesce(question, ''));
  id_ uuid;
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if not public.has_role('athlete') then
    raise exception 'not_athlete' using errcode = '42501';
  end if;
  -- Only someone past sign-up step 1, and so past the invite gate, may ask (M6-15, from the Codex review).
  perform public.require_step1();
  if char_length(q) not between 1 and 500 then
    raise exception 'bad_question' using errcode = '22023';
  end if;
  -- One at a time per athlete, so two quick questions cannot both take the last place.
  perform pg_advisory_xact_lock(hashtext('ai_questions:' || uid::text));
  if (select count(*) filter (where a.status <> 'failed') >= public.ai_daily_limit() or count(*) >= 2 * public.ai_daily_limit()
      from public.ai_questions a where a.user_id = uid and a.asked_on = public.india_today()) then
    raise exception 'ai_daily_limit' using errcode = '22023';
  end if;
  -- The global cap, checked under one shared lock so two people cannot both take the last place.
  perform pg_advisory_xact_lock(hashtext('ai_questions:global'));
  if (select count(*) from public.ai_questions a where a.asked_on = public.india_today() and a.status <> 'failed') >= public.ai_global_daily_cap() then
    raise exception 'ai_busy' using errcode = '22023';
  end if;
  insert into public.ai_questions (user_id, question) values (uid, q) returning id into id_;
  return id_;
end;
$$;
