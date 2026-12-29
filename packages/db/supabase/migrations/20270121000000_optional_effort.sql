-- FitSphere 2.0: a set can be logged without an effort, and the last one can be undone.
-- Additive: every existing row stays as it is. An empty effort is never a hard set (rpe >= 7 is not true for null).
alter table public.set_logs alter column rpe drop not null;

-- As in 20261122000000_set_logs.sql, but the effort may be null.
create or replace function public.log_set(session uuid, on_date date, item_position int, set_no int, reps int, load_kg numeric, rpe int)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  sched record;
  it public.session_items;
  log uuid;
  item_log uuid;
begin
  select * into sched from public.scheduled_session(session, on_date);
  if not found then
    raise exception 'not_scheduled' using errcode = '22023';
  end if;
  select * into it from public.session_items si where si.session_id = session and si.position = item_position;
  if it.id is null or it.type <> 'sets'
    or set_no is null or set_no not between 1 and 20
    or reps is null or reps not between 0 and 200
    or (load_kg is not null and (load_kg < 0 or load_kg > 500 or load_kg <> round(load_kg, 2)))
    or (rpe is not null and rpe not between 1 and 10) then
    raise exception 'bad_log' using errcode = '22023';
  end if;

  insert into public.session_logs (athlete_id, program_id, session_id, on_date, title, category_id)
  values (auth.uid(), sched.program_id, session, on_date, sched.title, sched.category_id)
  on conflict on constraint session_logs_athlete_id_session_id_on_date_key do update set title = excluded.title
  returning id into log;

  insert into public.item_logs (log_id, position, item_id, type)
  values (log, item_position, it.item_id, 'sets')
  on conflict on constraint item_logs_log_id_position_key do update set logged_at = now()
  returning id into item_log;

  insert into public.set_logs (item_log_id, set_no, reps, load_kg, rpe)
  values (item_log, set_no, reps, load_kg, rpe)
  on conflict on constraint set_logs_item_log_id_set_no_key do update
    set reps = excluded.reps, load_kg = excluded.load_kg, rpe = excluded.rpe, logged_at = now();
  return log;
end;
$$;

-- Takes back one of the caller's own sets while the session is open. Twice is the same as once, so a retry is safe.
-- An exercise or session left with nothing in it goes too, so Today does not offer to continue an empty session.
create function public.undo_set(session uuid, on_date date, item_position int, set_no int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  log public.session_logs;
begin
  select * into log from public.session_logs l
  where l.athlete_id = auth.uid() and l.session_id = session and l.on_date = undo_set.on_date
  for update;
  if log.id is null then
    return;
  end if;
  if log.completed_at is not null then
    -- A finished session keeps its sets, but a set already taken back needs nothing more.
    if exists (
      select 1 from public.set_logs x join public.item_logs i on i.id = x.item_log_id
      where i.log_id = log.id and i.position = item_position and x.set_no = undo_set.set_no
    ) then
      raise exception 'already_finished' using errcode = '22023';
    end if;
    return;
  end if;
  delete from public.set_logs x using public.item_logs i
  where x.item_log_id = i.id and i.log_id = log.id and i.position = item_position and x.set_no = undo_set.set_no;
  delete from public.item_logs i
  where i.log_id = log.id and i.position = item_position and i.type = 'sets'
    and not exists (select 1 from public.set_logs x where x.item_log_id = i.id);
  delete from public.session_logs l
  where l.id = log.id and not exists (select 1 from public.item_logs i where i.log_id = l.id);
end;
$$;

revoke execute on function public.undo_set(uuid, date, int, int) from public, anon;
grant execute on function public.undo_set(uuid, date, int, int) to authenticated;

-- One change to one set: saves it, or takes it back when `change` is null. `seen` is what the phone knew was saved, so numbers
-- saved from another phone are never written over unseen: they come back as {"theirs": ...} and nothing changes. Null means done.
-- The lock makes the check and the write one step. log_set stays as it was, for the app version already in use.
create function public.change_set(session uuid, on_date date, item_position int, set_no int, change jsonb, seen jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  now_saved jsonb;
begin
  if change = 'null'::jsonb then
    change := null;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || session::text || on_date::text, 0));
  select jsonb_build_object('reps', x.reps, 'loadKg', x.load_kg, 'rpe', x.rpe) into now_saved
  from public.set_logs x
  join public.item_logs i on i.id = x.item_log_id
  join public.session_logs l on l.id = i.log_id
  where l.athlete_id = auth.uid() and l.session_id = session and l.on_date = change_set.on_date
    and i.position = item_position and x.set_no = change_set.set_no;
  -- The same numbers are already saved: a retry writes nothing.
  if change = now_saved then
    return null;
  end if;
  if not exists (
    select 1 from jsonb_array_elements(seen || jsonb_build_array(change)) v where v.value = coalesce(now_saved, 'null'::jsonb)
  ) then
    return jsonb_build_object('theirs', now_saved);
  end if;
  if change is null then
    perform public.undo_set(session, on_date, item_position, set_no);
  else
    perform public.log_set(session, on_date, item_position, set_no, (change->>'reps')::int, (change->>'loadKg')::numeric, (change->>'rpe')::int);
  end if;
  return null;
end;
$$;

revoke execute on function public.change_set(uuid, date, int, int, jsonb, jsonb) from public, anon;
grant execute on function public.change_set(uuid, date, int, int, jsonb, jsonb) to authenticated;
