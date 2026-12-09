-- New-user path M4: nutrition guides (20270106000000_guide_kind.sql, 20270106000100_nutrition_guides.sql).
begin;
select plan(6);

create temp table guides as
  select i.* from public.content_items i join public.disciplines d on d.id = i.discipline_id
  where i.kind = 'guide' and d.category_id = 'sc' and d.slug = 'nutrition';
grant select on guides to public;

select is((select count(*)::int from guides where status = 'published' and not is_sample and author_id is null), 4, 'four nutrition guides are published, written by FitSphere');
select is_empty($$ select 1 from guides g where (select count(*) from public.content_steps s where s.item_id = g.id) < 3 $$, 'each guide has steps');
select is_empty($$ select 1 from guides g where g.safety not like 'Not medical advice.%' $$, 'each guide opens its safety note with "not medical advice"');
select is_empty($$ select 1 from guides g where lower(g.title || g.summary || g.mistakes || g.safety || coalesce((select string_agg(body, ' ') from public.content_steps s where s.item_id = g.id), '')) ~ '(kcal|calori)' $$,
  'no guide gives a calorie number or target');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.content_items where kind = 'guide'), 4, 'a visitor reads the guides');
reset role;

set local role service_role;
select is((select i.slug from public.retrieve_for_ai('How much protein should I eat to build muscle?') r join public.content_items i on i.id = r.item_id order by r.rank desc limit 1),
  'protein-for-training', 'the AI finds the protein guide for a protein question');
reset role;

select * from finish();
rollback;
