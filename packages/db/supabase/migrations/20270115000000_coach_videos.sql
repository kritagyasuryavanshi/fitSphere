-- Coach videos (owner decision, 2026-12-15). A lesson for everyone keeps its review. A YouTube video "for my athletes only"
-- skips it: it stays a draft forever, so every public page, search and the AI guide ignore it, and one policy opens it to
-- athletes whose program uses it.

alter table public.content_items
  add column athletes_only boolean not null default false,
  add constraint content_items_athletes_only_draft check (not athletes_only or status = 'draft');

-- The item is in a published version of a program the caller is in now.
create function public.in_my_program(item uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.session_items i
    join public.program_sessions s on s.id = i.session_id
    join public.program_versions v on v.id = s.version_id
    join public.enrollments e on e.program_id = v.program_id
    where i.item_id = item and v.published_at is not null and e.athlete_id = auth.uid() and e.status = 'active');
$$;
-- The caller logged it: their history keeps its name after they leave. The page still closes the video.
-- shortcut: the API still returns them the YouTube id they already watched; move the name into the log if videos ever live outside YouTube.
create function public.in_my_logs(item uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.item_logs i join public.session_logs l on l.id = i.log_id where i.item_id = item and l.athlete_id = auth.uid());
$$;
create policy content_items_select_my_coach on public.content_items for select to authenticated
  using (athletes_only and (public.in_my_program(id) or public.in_my_logs(id)));

create function public.require_video_coach()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role('coach') or exists (select 1 from public.coach_profiles where coach_id = auth.uid() and status = 'suspended') then
    raise exception 'not_coach' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

-- A video for the coach's own athletes: a title, a sport and a YouTube id.
create function public.save_coach_video(discipline uuid, title text, youtube text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_video_coach();
  clean text := btrim(coalesce(title, ''));
  sport text := (select d.category_id from public.disciplines d where d.id = discipline);
  new_id uuid := gen_random_uuid();
begin
  if clean = '' or char_length(clean) > 120 then
    raise exception 'title_required' using errcode = '22023';
  end if;
  if sport is null then
    raise exception 'bad_discipline' using errcode = '22023';
  end if;
  if youtube is null then
    raise exception 'video_required' using errcode = '22023';
  end if;
  insert into public.content_items (id, discipline_id, author_id, kind, slug, title, athletes_only, video_id)
  values (new_id, discipline, uid, case when sport = 'boxing' then 'drill' else 'exercise' end::public.content_kind, 'video-' || new_id, clean, true, youtube);
  return new_id;
end;
$$;

-- The coach removes a video for their athletes; an admin removes any of them. A row a program uses stays, without its video,
-- so the plan and old logs keep the name.
create function public.remove_video(item uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.content_items;
  by_admin boolean := public.is_admin();
begin
  select * into i from public.content_items where id = item for update;
  if not found or not i.athletes_only or not (by_admin or (i.author_id = auth.uid() and public.has_role('coach'))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.content_items set video_id = null where id = item;
  if not exists (select 1 from public.session_items s where s.item_id = item)
    and not exists (select 1 from public.item_logs l where l.item_id = item) then
    delete from public.content_items where id = item;
  end if;
  if by_admin then
    update public.reports set status = 'resolved', resolved_at = now(), resolved_by = auth.uid()
    where target_kind = 'video' and target_id = item::text and status = 'open';
    insert into public.audit_log (actor_id, action, target_id, details) values (auth.uid(), 'video_removed', item, jsonb_build_object('title', i.title));
  end if;
end;
$$;

-- Admins: every video a coach shares with their own athletes, newest first.
create function public.admin_videos()
returns table (id uuid, title text, coach text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
  select c.id, c.title, coalesce(nullif(p.display_name, ''), 'A coach'), c.created_at
  from public.content_items c
  left join public.profiles p on p.id = c.author_id
  where c.athletes_only and c.video_id is not null
  order by c.created_at desc
  -- shortcut: the newest 200; add paging when coaches pass that.
  limit 200;
end;
$$;
revoke all on function public.in_my_program(uuid), public.in_my_logs(uuid), public.require_video_coach(), public.save_coach_video(uuid, text, text),
  public.remove_video(uuid), public.admin_videos() from public, anon, authenticated;
grant execute on function public.in_my_program(uuid), public.in_my_logs(uuid), public.save_coach_video(uuid, text, text),
  public.remove_video(uuid), public.admin_videos() to authenticated;

-- submit_content as in 20261113000000_content.sql: a video for my athletes never goes to review.
create or replace function public.submit_content(item uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  i public.content_items;
  c public.categories;
begin
  select * into i from public.content_items where id = item for update;
  if not found or i.author_id is distinct from uid or not public.has_role('coach') then
    raise exception 'not_author' using errcode = '42501';
  end if;
  if i.athletes_only or i.status not in ('draft', 'needs_changes') then
    raise exception 'not_editable' using errcode = '22023';
  end if;
  select c2.* into c from public.categories c2 join public.disciplines d on d.category_id = c2.id where d.id = i.discipline_id;
  if i.video_id is null or btrim(i.mistakes) = '' or btrim(i.safety) = ''
    or (select count(*) from public.content_steps where item_id = item) < 3
    or (c.uses_supports and cardinality(i.supports) = 0)
    or (c.uses_muscles and not exists (select 1 from public.content_muscles where item_id = item)) then
    raise exception 'incomplete' using errcode = '22023';
  end if;
  update public.content_items set status = 'in_review' where id = item;
end;
$$;

-- save_program_draft as in 20261114000000_programs.sql: the coach's own videos for their athletes may go in.
create or replace function public.save_program_draft(program uuid, title text, summary text, weeks int, sessions jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  draft uuid := public.own_draft(program);
  s jsonb;
  i jsonb;
  sn int;
  n int;
  session uuid;
begin
  if jsonb_typeof(coalesce(sessions, '[]')) <> 'array' or jsonb_array_length(coalesce(sessions, '[]')) > 200 then
    raise exception 'bad_sessions' using errcode = '22023';
  end if;
  if weeks is null or weeks not between 1 and 26 then
    raise exception 'bad_weeks' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(title, ''))) not between 1 and 120 then
    raise exception 'title_required' using errcode = '22023';
  end if;
  update public.programs set title = btrim(coalesce(save_program_draft.title, '')), summary = left(btrim(coalesce(save_program_draft.summary, '')), 500),
    weeks = save_program_draft.weeks where id = program;
  delete from public.program_sessions where version_id = draft;

  for s, sn in select value, ordinality from jsonb_array_elements(coalesce(sessions, '[]')) with ordinality loop
    if (s->>'week') !~ '^\d{1,2}$' or (s->>'week')::int not between 1 and weeks or (s->>'day') !~ '^\d$' or (s->>'day')::int not between 1 and 7 then
      raise exception 'bad_day' using errcode = '22023';
    end if;
    if jsonb_typeof(coalesce(s->'items', '[]')) <> 'array' or jsonb_array_length(coalesce(s->'items', '[]')) > 30 then
      raise exception 'bad_items' using errcode = '22023';
    end if;
    insert into public.program_sessions (version_id, week, day, position, title)
    values (draft, (s->>'week')::int, (s->>'day')::int, sn, left(btrim(coalesce(s->>'title', '')), 80))
    returning id into session;
    for i, n in select value, ordinality from jsonb_array_elements(coalesce(s->'items', '[]')) with ordinality loop
      if coalesce(i->>'item', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or not exists (select 1 from public.content_items where id = (i->>'item')::uuid and (status = 'published' or (athletes_only and author_id = auth.uid() and video_id is not null))) then
        raise exception 'item_not_published' using errcode = '22023';
      end if;
      if (i->>'type') not in ('rounds', 'time', 'sets')
        or not public.valid_prescription((i->>'type')::public.prescription_type, i - 'item' - 'type' - 'cue') then
        raise exception 'bad_prescription' using errcode = '22023';
      end if;
      insert into public.session_items (session_id, position, item_id, type, prescription, cue)
      values (session, n, (i->>'item')::uuid, (i->>'type')::public.prescription_type, i - 'item' - 'type' - 'cue', left(btrim(coalesce(i->>'cue', '')), 200));
    end loop;
  end loop;
end;
$$;

-- save_lift_max as in 20270114000000_best_lifts.sql: also for the coach's own exercise in the athlete's program.
create or replace function public.save_lift_max(item uuid, max_kg numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  uid uuid := public.require_step1();
begin
  if max_kg is null or max_kg <= 0 or max_kg > 500 or max_kg <> round(max_kg, 2)
    or not exists (select 1 from public.content_items c where c.id = item and (c.status = 'published' or (c.athletes_only and public.in_my_program(c.id)))) then
    raise exception 'bad_max' using errcode = '22023';
  end if;
  insert into public.lift_maxes (athlete_id, item_id, max_kg) values (uid, item, max_kg)
  on conflict on constraint lift_maxes_pkey do update set max_kg = excluded.max_kg;
end;
$$;

-- Reports: an athlete reports a video from their coach.
alter table public.reports drop constraint reports_target_kind_check;
alter table public.reports add constraint reports_target_kind_check check (target_kind in ('review', 'message', 'coach', 'video'));
create or replace function public.report_content(kind text, target text, reason text, note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  id_ uuid;
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if reason is null or reason not in ('harassment', 'spam', 'unsafe_advice', 'fake', 'off_platform_payment', 'other') then
    raise exception 'bad_reason' using errcode = '22023';
  end if;
  if kind = 'message' then
    if not exists (select 1 from public.messages m join public.conversations c on c.id = m.conversation_id
        where m.id = (case when target ~ '^[0-9]{1,18}$' then target::bigint end) and (c.athlete_id = uid or c.coach_id = uid)) then
      raise exception 'not_yours' using errcode = '42501';
    end if;
  elsif kind = 'review' then
    if not exists (select 1 from public.reviews r where r.id = (case when public.is_uuid_text(target) then target::uuid end) and public.review_visible(r)) then
      raise exception 'not_found' using errcode = '22023';
    end if;
  elsif kind = 'coach' then
    if not exists (select 1 from public.coach_profiles p where p.coach_id = (case when public.is_uuid_text(target) then target::uuid end) and p.status = 'live') then
      raise exception 'not_found' using errcode = '22023';
    end if;
  elsif kind = 'video' then
    if not exists (select 1 from public.content_items c where c.id = (case when public.is_uuid_text(target) then target::uuid end)
        and c.athletes_only and (public.in_my_program(c.id) or public.in_my_logs(c.id))) then
      raise exception 'not_found' using errcode = '22023';
    end if;
  else
    raise exception 'bad_kind' using errcode = '22023';
  end if;
  select r.id into id_ from public.reports r where r.reporter_id = uid and r.target_kind = kind and r.target_id = target and r.status = 'open';
  if id_ is null then
    insert into public.reports (reporter_id, target_kind, target_id, reason, note) values (uid, kind, target, reason, left(nullif(btrim(note), ''), 500))
    returning id into id_;
  end if;
  return id_;
end;
$$;

create or replace function public.admin_reports()
returns table (id uuid, target_kind text, target_id text, reason text, note text, created_at timestamptz, summary text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
  select r.id, r.target_kind, r.target_id, r.reason, r.note, r.created_at,
    case r.target_kind
      when 'review' then (select left(v.body, 200) from public.reviews v where v.id = (case when public.is_uuid_text(r.target_id) then r.target_id::uuid end))
      when 'coach' then (select coalesce(nullif(p.display_name, ''), 'A coach') from public.profiles p where p.id = (case when public.is_uuid_text(r.target_id) then r.target_id::uuid end))
      when 'video' then (select c.title || ', by ' || coalesce(nullif(p.display_name, ''), 'a coach') from public.content_items c left join public.profiles p on p.id = c.author_id
        where c.id = (case when public.is_uuid_text(r.target_id) then r.target_id::uuid end))
      else 'A message: open it to read it with the messages around it'
    end
  from public.reports r where r.status = 'open'
  order by r.created_at;
end;
$$;

-- export_my_data as in 20270114000000_best_lifts.sql, plus the videos a coach made for their athletes.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'email', (select email from auth.users where id = uid),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = uid),
    'roles', coalesce((select jsonb_agg(r.role order by r.role) from public.user_roles r where r.user_id = uid), '[]'),
    'sports', coalesce((select jsonb_agg(jsonb_build_object('sport', a.category_id, 'answers', a.answers)) from public.athlete_prefs a where a.user_id = uid), '[]'),
    'training', (select to_jsonb(b) - 'user_id' from public.athlete_basics b where b.user_id = uid),
    'body_metrics', coalesce((select jsonb_agg(to_jsonb(m) - 'user_id' order by m.measured_at) from public.body_metrics m where m.user_id = uid), '[]'),
    'consents', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id' order by c.created_at) from public.consents c where c.user_id = uid), '[]'),
    'coach_applications', coalesce((select jsonb_agg(to_jsonb(x) - 'user_id' - 'decided_by' order by x.created_at) from public.coach_applications x where x.user_id = uid), '[]'),
    'saved', coalesce((select jsonb_agg(jsonb_build_object('item', c.slug, 'at', s.created_at) order by s.created_at)
      from public.saves s join public.content_items c on c.id = s.item_id where s.user_id = uid), '[]'),
    'completed', coalesce((select jsonb_agg(jsonb_build_object('item', c.slug, 'at', s.created_at) order by s.created_at)
      from public.completions s join public.content_items c on c.id = s.item_id where s.user_id = uid), '[]'),
    'programs', coalesce((select jsonb_agg(jsonb_build_object('program', coalesce((select v.title from public.program_versions v where v.id = public.version_in_effect(p.id, public.india_today())), ''), 'status', e.status, 'start_date', e.start_date,
        'joined_at', e.joined_at, 'ended_at', e.ended_at) order by e.joined_at)
      from public.enrollments e join public.programs p on p.id = e.program_id where e.athlete_id = uid), '[]'),
    'training_logs', coalesce((select jsonb_agg(to_jsonb(l) - 'athlete_id' || jsonb_build_object('items',
        coalesce((select jsonb_agg(to_jsonb(i) - 'log_id' || jsonb_build_object('sets',
            coalesce((select jsonb_agg(to_jsonb(x) - 'item_log_id' order by x.set_no) from public.set_logs x where x.item_log_id = i.id), '[]'))
          order by i.position) from public.item_logs i where i.log_id = l.id), '[]'))
        order by l.on_date, l.started_at)
      from public.session_logs l where l.athlete_id = uid), '[]'),
    'lift_maxes', coalesce((select jsonb_agg(jsonb_build_object('exercise', c.title, 'max_kg', m.max_kg, 'on', m.on_date) order by m.on_date, c.title)
      from public.lift_maxes m join public.content_items c on c.id = m.item_id where m.athlete_id = uid), '[]'),
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('at', f.created_at, 'coach', f.coach_name, 'program', f.program_title, 'body', f.body,
        'replies', coalesce((select jsonb_agg(jsonb_build_object('at', r.created_at, 'body', r.body) order by r.created_at) from public.feedback_replies r where r.feedback_id = f.id), '[]'))
        order by f.created_at)
      from public.feedback f where f.athlete_id = uid), '[]'),
    'email_prefs', (select to_jsonb(p) - 'user_id' from public.email_prefs p where p.user_id = uid),
    'notifications', coalesce((select jsonb_agg(jsonb_build_object('kind', n.kind, 'title', n.title, 'body', n.body, 'at', n.created_at, 'read_at', n.read_at) order by n.created_at)
      from public.notifications n where n.user_id = uid), '[]'),
    'coach', (select to_jsonb(cp) - 'coach_id' - 'payout_account_id' || jsonb_build_object(
        'packages', coalesce((select jsonb_agg(to_jsonb(p) - 'coach_id' order by p.created_at) from public.packages p where p.coach_id = uid), '[]'),
        'slots', coalesce((select jsonb_agg(to_jsonb(a) - 'coach_id' - 'id' order by a.dow, a.start_time) from public.availability_slots a where a.coach_id = uid), '[]'),
        'credentials', coalesce((select jsonb_agg(to_jsonb(c) - 'coach_id' - 'decided_by' order by c.created_at) from public.credentials c where c.coach_id = uid), '[]'))
      from public.coach_profiles cp where cp.coach_id = uid),
    'coaching', coalesce((select jsonb_agg(jsonb_build_object('coach', coalesce(nullif(p.display_name, ''), 'Coach'), 'package', g.package_title,
        'price_paise', g.price_paise, 'start_date', g.start_date, 'days_per_week', g.days_per_week, 'goals', g.goals, 'share_data', g.share_data,
        'status', g.status, 'requested_at', g.created_at, 'decided_at', g.decided_at, 'ended_at', g.ended_at,
        'cancel_reason', (select r.reason from public.cancel_reasons r where r.engagement_id = g.id)) order by g.created_at)
      from public.engagements g left join public.profiles p on p.id = g.coach_id where g.athlete_id = uid), '[]'),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('conversation', c.id,
        'from', case when m.sender_id = uid then 'You' else coalesce(nullif(p.display_name, ''), case when c.coach_id = m.sender_id then 'Coach' else 'Athlete' end) end,
        'body', m.body, 'at', m.created_at) order by c.id, m.id)
      from public.messages m join public.conversations c on c.id = m.conversation_id
      left join public.profiles p on p.id = m.sender_id
      where c.athlete_id = uid or c.coach_id = uid), '[]'),
    'ai_questions', coalesce((select jsonb_agg(jsonb_build_object('asked_on', q.asked_on, 'question', q.question, 'answer', q.answer ->> 'text',
        'kind', q.kind, 'at', q.created_at) order by q.created_at)
      from public.ai_questions q where q.user_id = uid), '[]'),
    'pain_reports', coalesce((select jsonb_agg(jsonb_build_object('on', p.reported_on, 'source', p.source) order by p.created_at)
      from public.pain_reports p where p.athlete_id = uid), '[]'),
    'added_to_today', coalesce((select jsonb_agg(jsonb_build_object('on', t.on_date, 'item', c.slug) order by t.created_at)
      from public.today_extras t join public.content_items c on c.id = t.item_id where t.athlete_id = uid), '[]'),
    'shortlist', coalesce((select jsonb_agg(jsonb_build_object('coach', s.coach_id, 'at', s.created_at) order by s.created_at)
      from public.shortlists s where s.athlete_id = uid), '[]'),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('package', g.package_title, 'rating', r.rating, 'technique', r.technique,
        'feedback_speed', r.feedback_speed, 'value_for_money', r.value_for_money, 'body', r.body, 'at', r.created_at,
        'coach_reply', r.coach_reply) order by r.created_at)
      from public.reviews r join public.engagements g on g.id = r.engagement_id where r.athlete_id = uid), '[]'),
    'review_replies', coalesce((select jsonb_agg(jsonb_build_object('reply', r.coach_reply, 'at', r.replied_at) order by r.replied_at)
      from public.reviews r where r.coach_id = uid and r.coach_reply is not null), '[]'),
    -- Money: each payment with its refunds and the subscription; the refund note and who asked stay out (admin only).
    'payments', coalesce((select jsonb_agg(jsonb_build_object('package', g.package_title, 'kind', o.kind, 'amount_paise', o.amount_paise,
        'currency', o.currency, 'period_start', o.period_start, 'period_end', o.period_end, 'status', o.status,
        'created_at', o.created_at, 'paid_at', o.paid_at,
        'subscription_status', (select s.status from public.subscriptions s where s.engagement_id = g.id order by s.created_at desc limit 1),
        'refunds', coalesce((select jsonb_agg(jsonb_build_object('amount_paise', r.amount_paise, 'reason', r.reason, 'status', r.status,
            'at', r.created_at, 'processed_at', r.processed_at) order by r.created_at)
          from public.payments p join public.refunds r on r.payment_id = p.id where p.order_id = o.id), '[]'))
        order by o.created_at)
      from public.orders o join public.engagements g on g.id = o.engagement_id where g.athlete_id = uid), '[]'),
    'payouts', coalesce((select jsonb_agg(jsonb_build_object('gross_paise', x.gross_paise, 'fee_paise', x.fee_paise, 'net_paise', x.net_paise,
        'status', x.status, 'hold_until', x.hold_until, 'at', x.created_at) order by x.created_at)
      from public.payouts x where x.coach_id = uid), '[]'),
    -- M4-15: stories about the person or written by them, every revision, with the approvals.
    'stories', coalesce((select jsonb_agg(jsonb_build_object('role', case when s.athlete_id = uid then 'client' else 'coach' end,
        'current_rev', s.current_rev, 'approved_rev', s.approved_rev, 'photos_approved_rev', s.photos_approved_rev, 'withdrawn_at', s.withdrawn_at,
        'revisions', (select jsonb_agg(jsonb_build_object('rev', r.rev, 'body', r.body, 'photo_keys', r.photo_keys, 'at', r.created_at) order by r.rev)
          from public.story_revisions r where r.story_id = s.id)) order by s.created_at)
      from public.stories s where s.athlete_id = uid or s.coach_id = uid), '[]'),
    'videos_for_my_athletes', coalesce((select jsonb_agg(jsonb_build_object('title', c.title, 'youtube', c.video_id, 'at', c.created_at) order by c.created_at)
      from public.content_items c where c.author_id = uid and c.athletes_only), '[]'),
    'account_created_at', (select created_at from auth.users where id = uid),
    'last_sign_in_at', (select last_sign_in_at from auth.users where id = uid),
    'queued_emails', coalesce((select jsonb_agg(jsonb_build_object('to', o.to_email, 'template', o.template, 'data', o.data, 'created_at', o.created_at, 'sent_at', o.sent_at) order by o.id)
      from public.email_outbox o where o.user_id = uid or lower(o.to_email) = lower((select email from auth.users where id = uid))), '[]'),
    -- Role changes about the person, by action and time; the other party shows only as an id.
    'audit_events', coalesce((select jsonb_agg(jsonb_build_object('action', l.action, 'details', l.details, 'at', l.created_at) order by l.id)
      from public.audit_log l where l.target_id = uid), '[]')
  );
end;
$$;

-- A video for my athletes changes only through save_coach_video and remove_video, so a removed video stays removed.
create or replace function public.save_content_draft(
  item uuid, discipline uuid, kind public.content_kind, title text, summary text, level public.content_level,
  duration_min int, equipment text[], supports text[], video_id text, mistakes text, safety text,
  steps text[], muscles text[], prerequisites uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  clean_title text := btrim(coalesce(title, ''));
  clean_steps text[] := array(select btrim(s) from unnest(coalesce(steps, '{}')) with ordinality u(s, n) where btrim(s) <> '' order by n);
  base text;
  existing public.content_items;
begin
  if not public.has_role('coach') then
    raise exception 'not_coach' using errcode = '42501';
  end if;
  if clean_title = '' then
    raise exception 'title_required' using errcode = '22023';
  end if;
  if not exists (select 1 from public.disciplines where id = discipline) then
    raise exception 'bad_discipline' using errcode = '22023';
  end if;
  if coalesce(cardinality(equipment), 0) > 20 or coalesce(cardinality(supports), 0) > 20
    or exists (select 1 from unnest(coalesce(equipment, '{}') || coalesce(supports, '{}')) t where t is null or t !~ '^[a-z0-9_]{1,40}$') then
    raise exception 'bad_tag' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(coalesce(muscles, '{}')) m where m is null or m not in (select id from public.muscles)) then
    raise exception 'bad_muscle' using errcode = '22023';
  end if;
  if cardinality(clean_steps) > 30 or exists (select 1 from unnest(clean_steps) s where char_length(s) > 500) then
    raise exception 'steps_too_long' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(coalesce(prerequisites, '{}')) p where p is null or p = item
             or p not in (select id from public.content_items where status = 'published')) then
    raise exception 'bad_link' using errcode = '22023';
  end if;

  if item is null then
    base := coalesce(nullif(left(btrim(regexp_replace(lower(clean_title), '[^a-z0-9]+', '-', 'g'), '-'), 60), ''), 'lesson');
    if exists (select 1 from public.content_items where slug = base) then
      base := base || '-' || substr(md5(gen_random_uuid()::text), 1, 6);
    end if;
    begin
      insert into public.content_items (discipline_id, author_id, kind, slug, title)
      values (discipline, uid, save_content_draft.kind, base, clean_title) returning id into item;
    exception when unique_violation then
      -- Two coaches saved the same new title at once; the second gets a suffix.
      insert into public.content_items (discipline_id, author_id, kind, slug, title)
      values (discipline, uid, save_content_draft.kind, left(base, 60) || '-' || substr(md5(gen_random_uuid()::text), 1, 6), clean_title) returning id into item;
    end;
  else
    select * into existing from public.content_items where id = item for update;
    if not found or existing.author_id is distinct from uid then
      raise exception 'not_author' using errcode = '42501';
    end if;
    if existing.athletes_only or existing.status not in ('draft', 'needs_changes') then
      raise exception 'not_editable' using errcode = '22023';
    end if;
  end if;

  update public.content_items set
    discipline_id = discipline, kind = save_content_draft.kind, title = clean_title,
    summary = left(btrim(coalesce(save_content_draft.summary, '')), 500), level = save_content_draft.level,
    duration_min = save_content_draft.duration_min, equipment = coalesce(save_content_draft.equipment, '{}'),
    supports = coalesce(save_content_draft.supports, '{}'), video_id = nullif(btrim(coalesce(save_content_draft.video_id, '')), ''),
    mistakes = left(btrim(coalesce(save_content_draft.mistakes, '')), 1000), safety = left(btrim(coalesce(save_content_draft.safety, '')), 1000)
  where id = item;

  delete from public.content_steps where item_id = item;
  insert into public.content_steps (item_id, position, body) select item, n, s from unnest(clean_steps) with ordinality u(s, n);
  delete from public.content_muscles where item_id = item;
  insert into public.content_muscles (item_id, muscle_id, is_primary)
    select item, m, n = 1 from unnest(coalesce(muscles, '{}')) with ordinality u(m, n) on conflict do nothing;
  delete from public.content_links l where l.from_id = item and l.kind = 'prerequisite';
  insert into public.content_links (from_id, to_id, kind, sort)
    select item, p, 'prerequisite', n from unnest(coalesce(prerequisites, '{}')) with ordinality u(p, n) on conflict do nothing;
  return item;
end;
$$;

create or replace function public.save_content_demo(item uuid, video_start int, video_end int, positions jsonb, faults jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  existing public.content_items;
  clean_positions jsonb;
  clean_faults jsonb;
begin
  if not public.has_role('coach') then
    raise exception 'not_coach' using errcode = '42501';
  end if;
  select * into existing from public.content_items where id = item for update;
  if not found or existing.author_id is distinct from uid then
    raise exception 'not_author' using errcode = '42501';
  end if;
  if existing.athletes_only or existing.status not in ('draft', 'needs_changes') then
    raise exception 'not_editable' using errcode = '22023';
  end if;
  if (video_start is not null and video_start not between 0 and 43200)
    or (video_end is not null and (video_end not between 1 and 43200 or video_end <= coalesce(video_start, 0) or video_end - coalesce(video_start, 0) > 120)) then
    raise exception 'bad_clip' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(positions, '[]')) <> 'array' or jsonb_typeof(coalesce(faults, '[]')) <> 'array' then
    raise exception 'bad_demo' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(positions, '[]')) p
             where jsonb_typeof(p) <> 'object' or char_length(coalesce(p->>'label', '')) > 40 or char_length(coalesce(p->>'cue', '')) > 200
               or (p ? 'at' and p->'at' <> 'null' and (jsonb_typeof(p->'at') <> 'number' or (p->>'at')::numeric not between 0 and 43200)))
    or exists (select 1 from jsonb_array_elements(coalesce(faults, '[]')) f
               where jsonb_typeof(f) <> 'object' or char_length(coalesce(f->>'wrong', '')) > 200 or char_length(coalesce(f->>'right', '')) > 200) then
    raise exception 'bad_demo' using errcode = '22023';
  end if;

  -- Keep only filled rows, trimmed, in order.
  select coalesce(jsonb_agg(jsonb_build_object('label', btrim(p->>'label'), 'cue', btrim(coalesce(p->>'cue', '')),
           'at', case when p ? 'at' and p->'at' <> 'null' then floor((p->>'at')::numeric)::int end) order by n), '[]')
    into clean_positions
    from jsonb_array_elements(coalesce(positions, '[]')) with ordinality u(p, n)
    where btrim(coalesce(p->>'label', '')) <> '';
  select coalesce(jsonb_agg(jsonb_build_object('wrong', btrim(coalesce(f->>'wrong', '')), 'right', btrim(coalesce(f->>'right', ''))) order by n), '[]')
    into clean_faults
    from jsonb_array_elements(coalesce(faults, '[]')) with ordinality u(f, n)
    where btrim(coalesce(f->>'wrong', '')) <> '' or btrim(coalesce(f->>'right', '')) <> '';
  if jsonb_array_length(clean_positions) > 4 or jsonb_array_length(clean_faults) > 6 then
    raise exception 'bad_demo' using errcode = '22023';
  end if;

  update public.content_items c set
    video_start = save_content_demo.video_start, video_end = save_content_demo.video_end,
    positions = clean_positions, faults = clean_faults
  where c.id = item;
end;
$$;
