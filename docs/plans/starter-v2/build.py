"""Builds the second-version starter plan migrations (docs/memory/decision-starter-plans-v2.md).

Run: python docs/plans/starter-v2/build.py sc
It writes packages/db/supabase/migrations/<stamp>_starter_<sport>_v2.sql from the cards and plans below.
"""
import json
import sys
from pathlib import Path

from content_boxing import BOXING_CARDS, boxing_plans
from content_gym import GYM_CARDS, gym_plans
from content_sc import SC_CARDS, sc_plans

ROOT = Path(__file__).resolve().parents[3]
MIG = ROOT / 'packages/db/supabase/migrations'

SPORTS = {
    # sport: (stamp, cards, plans, old plan slugs to retire)
    'sc': ('20270117000000', SC_CARDS, sc_plans, ['sc-athletic-base']),
    'gym': ('20270118000000', GYM_CARDS, gym_plans, ['gym-foundations']),
    'boxing': ('20270119000000', BOXING_CARDS, boxing_plans, ['boxing-basics']),
}

SETUP = """-- The retire switch and the seed function, used by every second-version starter plan migration.
-- A retired starter plan leaves the start page and cannot be started; athletes already in it keep it.
alter table public.programs add column retired_at timestamptz;

create or replace function public.starter_ready(program uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with v as (select public.version_in_effect(program, public.india_today()) as id)
  select public.program_is_starter(program)
    and not exists (select 1 from public.programs where id = program and retired_at is not null)
    and exists (
      select 1 from public.session_items si join public.program_sessions s on s.id = si.session_id where s.version_id = (select id from v)
    ) and not exists (
      select 1 from public.session_items si
      join public.program_sessions s on s.id = si.session_id
      join public.content_items i on i.id = si.item_id
      where s.version_id = (select id from v) and (i.status <> 'published' or i.is_sample)
    );
$$;

-- Cards first: a sample of the same slug is replaced, a new slug is added, real work is never overwritten.
-- Then each plan once; changing one later is a new migration that publishes a new version.
create function public.seed_starter(cards jsonb, plans jsonb)
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  plan jsonb;
  r jsonb;
  s jsonb;
  item uuid;
  prog uuid;
  ver uuid;
  sess uuid;
begin
  for r in select value from jsonb_array_elements(cards) loop
    item := null;
    update public.content_items set
      summary = r->>'summary', mistakes = r->>'mistakes', safety = r->>'safety', dose = r->'dose',
      is_sample = false, status = 'published', published_at = now(), author_id = null, reviewed_by = null, review_note = null
    where slug = r->>'slug' and is_sample
    returning id into item;
    if item is null and r ? 'new' and not exists (select 1 from public.content_items where slug = r->>'slug') then
      insert into public.content_items (discipline_id, kind, slug, title, summary, level, duration_min, drill_type, supports, mistakes, safety, dose, is_sample, status, published_at)
      values ((select id from public.disciplines where category_id = r->'new'->>'cat' and slug = r->'new'->>'disc'),
        (r->'new'->>'kind')::public.content_kind, r->>'slug', r->'new'->>'title', r->>'summary', 'beginner', (r->'new'->>'min')::smallint,
        r->'new'->>'type', array(select jsonb_array_elements_text(r->'new'->'supports')), r->>'mistakes', r->>'safety', r->'dose', false, 'published', now())
      returning id into item;
    end if;
    if item is null then
      raise notice 'card % skipped: it is no longer a sample', r->>'slug';
      continue;
    end if;
    delete from public.content_steps where item_id = item;
    delete from public.content_notes where item_id = item;
    delete from public.content_faults where item_id = item;
    insert into public.content_steps (item_id, position, body)
      select item, x.n, x.body from jsonb_array_elements_text(r->'steps') with ordinality x(body, n);
    insert into public.content_notes (item_id, kind, position, title, body)
      select item, (n.v->>'kind')::public.content_note_kind, row_number() over (partition by n.v->>'kind' order by n.i), n.v->>'title', n.v->>'body'
      from jsonb_array_elements(r->'notes') with ordinality n(v, i);
    insert into public.content_faults (item_id, position, name, looks_like, cue, fix, check_id)
      select item, f.i, f.v->>'name', f.v->>'looks_like', f.v->>'cue', f.v->>'fix', f.v->>'check_id'
      from jsonb_array_elements(r->'faults') with ordinality f(v, i);
    if r ? 'muscles' then
      delete from public.content_muscles where item_id = item;
      insert into public.content_muscles (item_id, muscle_id, is_primary)
        select item, m.v->>0, (m.v->>1)::boolean from jsonb_array_elements(r->'muscles') m(v);
    end if;
  end loop;

  for plan in select value from jsonb_array_elements(plans) loop
    if exists (select 1 from public.programs where slug = plan->>'slug') then
      continue;
    end if;
    insert into public.programs (kind, slug, category_id, title, summary, weeks)
    values ('starter', plan->>'slug', plan->>'category', plan->>'title', plan->>'summary', (plan->>'weeks')::smallint)
    returning id into prog;
    insert into public.program_versions (program_id, version, published_at, effective_from, title, summary, weeks)
    values (prog, 1, now(), public.india_today(), plan->>'title', plan->>'summary', (plan->>'weeks')::smallint)
    returning id into ver;
    for s in select value from jsonb_array_elements(plan->'sessions') loop
      insert into public.program_sessions (version_id, week, day, position, title)
      values (ver, (s->>'week')::smallint, (s->>'day')::smallint, 1, s->>'title')
      returning id into sess;
      insert into public.session_items (session_id, position, item_id, type, prescription, cue)
        select sess, i.n, (select id from public.content_items where slug = i.v->>'item'), (i.v->>'type')::public.prescription_type,
          i.v->'prescription', coalesce(i.v->>'cue', '')
        from jsonb_array_elements(s->'items') with ordinality i(v, n);
    end loop;
  end loop;
end;
$fn$;
revoke execute on function public.seed_starter(jsonb, jsonb) from public, anon, authenticated;

-- Retires old plans only once every replacement is ready; otherwise the whole migration fails and rolls back,
-- so new athletes are never left with no plan for a sport.
create function public.retire_starters(old text[], replacements text[])
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  blocking text;
begin
  if coalesce(cardinality(replacements), 0) = 0 then
    raise exception 'name the replacement plans before retiring any';
  end if;
  select string_agg(distinct coalesce(i.slug, r), ', ') into blocking
  from unnest(replacements) r
  left join public.programs p on p.slug = r and p.kind = 'starter'
  left join public.program_sessions s on s.version_id = public.version_in_effect(p.id, public.india_today())
  left join public.session_items si on si.session_id = s.id
  left join public.content_items i on i.id = si.item_id and (i.status <> 'published' or i.is_sample)
  where p.id is null or i.id is not null or not public.starter_ready(p.id);
  if blocking is not null then
    raise exception 'starter plans not ready, so nothing is retired: %', blocking;
  end if;
  update public.programs set retired_at = now() where kind = 'starter' and retired_at is null and slug = any(old);
end;
$fn$;
revoke execute on function public.retire_starters(text[], text[]) from public, anon, authenticated;

"""


def check(cards, plans):
    slugs = {c['slug'] for c in cards}
    for p in plans:
        assert p['weeks'] * 3 == len(p['sessions']), p['slug']
        for s in p['sessions']:
            for i in s['items']:
                assert len(i.get('cue', '')) <= 200, (p['slug'], s['week'], i['item'], len(i['cue']))
    return slugs


def main(sport):
    stamp, cards, plans_fn, retire = SPORTS[sport]
    plans = plans_fn()
    check(cards, plans)
    sql = f"-- Starter plans, second version: {sport}. Built by docs/plans/starter-v2/build.py; do not edit by hand.\n"
    sql += "-- Decision: docs/memory/decision-starter-plans-v2.md. Research: docs/plans/research/starter-" + sport + "-research.md.\n\n"
    if sport == 'sc':
        sql += SETUP
    sql += "select public.seed_starter($cards$" + json.dumps(cards, indent=1, ensure_ascii=False) + "$cards$::jsonb,\n"
    sql += "  $plan$" + json.dumps(plans, indent=1, ensure_ascii=False) + "$plan$::jsonb);\n\n"
    sql += "-- The plans these replace: new athletes get the new ones; athletes already in an old one keep it.\n"
    sql += "select public.retire_starters(array[" + ', '.join(f"'{x}'" for x in retire) + "], array[" + ', '.join(f"'{p['slug']}'" for p in plans) + "]);\n"
    out = MIG / f'{stamp}_starter_{sport}_v2.sql'
    out.write_text(sql, encoding='utf-8', newline='\n')
    print(out.name, len(plans), 'plans', sum(len(p['sessions']) for p in plans), 'sessions', len(cards), 'cards')


if __name__ == '__main__':
    main(sys.argv[1])
