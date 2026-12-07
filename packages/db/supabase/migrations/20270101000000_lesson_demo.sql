-- How-to-perform lesson page: a looping clip of the movement, key positions and do/don't pairs.
-- video_start and video_end (seconds) cut the YouTube video down to the movement, which loops muted.
-- positions: up to 4 key positions, each {label, cue, at}; at is an optional second to jump the clip to.
-- faults: up to 6 do/don't pairs, each {wrong, right}.
alter table public.content_items
  add column video_start int check (video_start between 0 and 43200),
  add column video_end int check (video_end between 1 and 43200),
  add column positions jsonb not null default '[]' check (jsonb_typeof(positions) = 'array' and jsonb_array_length(positions) <= 4),
  add column faults jsonb not null default '[]' check (jsonb_typeof(faults) = 'array' and jsonb_array_length(faults) <= 6),
  add constraint content_items_video_clip check (video_end is null or video_end > coalesce(video_start, 0) and video_end - coalesce(video_start, 0) <= 120);

-- The editor saves these after save_content_draft, under the same author and status rules.
create function public.save_content_demo(item uuid, video_start int, video_end int, positions jsonb, faults jsonb)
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
  if existing.status not in ('draft', 'needs_changes') then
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
revoke execute on function public.save_content_demo(uuid, int, int, jsonb, jsonb) from public, anon;
grant execute on function public.save_content_demo(uuid, int, int, jsonb, jsonb) to authenticated;
