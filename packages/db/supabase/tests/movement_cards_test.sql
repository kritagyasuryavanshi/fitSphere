-- Boxing movement cards (docs/plans/boxing-cards.md, M1): the 5 reviewed cards replace the samples of the same slug,
-- wait in review until the owner approves, keep their notes and faults hidden until then, and reach the AI guide after.
begin;
select plan(19);

create temp table cards as select unnest(array['stance', 'guard', 'jab', 'cross', 'slip']) slug;
grant select on cards to public;
-- Later migrations publish the cards (20270105000000_boxing_basics.sql). Put them back in review, as M1 left them.
update public.content_items set status = 'in_review', published_at = null where slug in ('stance', 'guard', 'jab', 'cross', 'slip');

-- The new tables follow the content tables: RLS on, nobody writes directly.
select ok((select bool_and(relrowsecurity) from pg_class where oid in ('public.content_notes'::regclass, 'public.content_faults'::regclass)), 'RLS is on for notes and faults');
select ok(not has_table_privilege('authenticated', 'public.content_faults', 'insert') and not has_table_privilege('anon', 'public.content_notes', 'insert'),
  'visitors and signed-in people cannot write notes or faults');

-- The seeded cards: real (not sample), waiting for review, with no coach author.
select is((select count(*)::int from public.content_items i join cards c using (slug) where not i.is_sample and i.status = 'in_review' and i.author_id is null and i.published_at is null), 5,
  'the 5 cards are in review, not samples, with no author');
select is_empty($$ select 1 from public.content_items i join cards c using (slug)
  where (select count(*) from public.content_notes n where n.item_id = i.id and n.kind = 'cue') not between 3 and 5
     or (select count(*) from public.content_faults f where f.item_id = i.id) not between 3 and 5 $$, 'every card has 3 to 5 cues and 3 to 5 faults');
select is_empty($$ select 1 from public.content_items i join cards c using (slug)
  where (select count(*) from public.content_notes n where n.item_id = i.id and n.kind = 'drill') < 1
     or (select count(*) from public.content_notes n where n.item_id = i.id and n.kind = 'easier') <> 1
     or (select count(*) from public.content_notes n where n.item_id = i.id and n.kind = 'harder') <> 1
     or (select count(*) from public.content_steps s where s.item_id = i.id) < 3
     or jsonb_array_length(i.dose) < 1 or btrim(i.safety) = '' $$, 'every card has drills, one easier and one harder version, steps, a dose and safety');
-- Search reads mistakes, not the faults table, so every fault name must be in it.
select is_empty($$ select f.name from public.content_faults f join public.content_items i on i.id = f.item_id where i.mistakes not ilike '%' || f.name || '%' $$,
  'every fault name is in the item''s mistakes, so search finds it');
select is((select array_agg(check_id order by check_id) from public.content_faults where check_id is not null),
  array['cross.lead_hand', 'cross.reach', 'cross.turn', 'guard.elbows', 'guard.hands', 'jab.reach', 'jab.rear_hand', 'jab.return', 'stance.balance', 'stance.knees', 'stance.length'],
  'the camera checks are the ones the spec names; slip has none');
select is((select count(*)::int from public.content_links l join public.content_items f on f.id = l.from_id join public.content_items t on t.id = l.to_id
  where l.kind = 'prerequisite' and (f.slug, t.slug) in (('guard', 'stance'), ('jab', 'guard'), ('cross', 'jab'), ('slip', 'guard'))), 4, 'the prerequisite chain is kept');

-- Running the seed again changes nothing: the cards are no longer samples, so it skips them.
create temp table before as select (select count(*) from public.content_faults) f, (select count(*) from public.content_notes) n, (select md5(string_agg(summary, '' order by slug)) from public.content_items) s;
select public.seed_movement_cards();
select is((select count(*) from public.content_faults) || '|' || (select count(*) from public.content_notes) || '|' || (select md5(string_agg(summary, '' order by slug)) from public.content_items),
  (select f || '|' || n || '|' || s from before), 'the seed never overwrites a card that is no longer a sample');

-- In review: hidden from visitors and from the AI guide.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is_empty($$ select 1 from public.content_faults f join public.content_items i on i.id = f.item_id where i.slug in ('stance', 'guard', 'jab', 'cross', 'slip') $$, 'a visitor sees no faults of a card in review');
select is_empty($$ select 1 from public.content_notes n join public.content_items i on i.id = n.item_id where i.slug in ('stance', 'guard', 'jab', 'cross', 'slip') $$, 'nor its notes');
reset role;
set local role service_role;
select is((select count(*)::int from public.retrieve_for_ai('How do I stop my elbows flaring in my guard?') r join cards c using (slug)), 0, 'the AI guide cannot use a card in review');
reset role;

-- The owner approves the guard in the existing review flow; the card has no author, and that is allowed.
insert into auth.users (id, email, email_confirmed_at) values ('e0000000-0000-0000-0000-0000000000a1', 'owner@t.test', now());
insert into public.user_roles (user_id, role) values ('e0000000-0000-0000-0000-0000000000a1', 'admin');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select ok((select count(*) = 5 from public.content_faults f join public.content_items i on i.id = f.item_id where i.slug = 'guard'), 'the reviewer sees the faults of a card in review');
select lives_ok($$ select public.review_content((select id from public.content_items where slug = 'guard'), true, '') $$, 'the owner approves the guard card');
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.content_faults f join public.content_items i on i.id = f.item_id where i.slug = 'guard'), 5, 'a visitor sees the published card''s faults');
select is((select count(*)::int from public.content_faults f join public.content_items i on i.id = f.item_id where i.slug = 'jab'), 0, 'but still none of a card in review');
reset role;

set local role service_role;
select is((select slug from public.retrieve_for_ai('How do I stop my elbows flaring in my guard?') order by rank desc limit 1), 'guard', 'the AI guide finds the approved card by a fault''s words');
select ok((select coaching like 'Cues: %' and coaching like '%Elbows flare. Looks like: %Fix: Hold a small towel%' and coaching like '%Easier: %' from public.retrieve_for_ai('elbows flare guard') where slug = 'guard'),
  'and gets its cues, each fault with its look, cue and fix, and the easier and harder versions');
select ok((select dose -> 0 ->> 'value' = '3 x 30 s' from public.retrieve_for_ai('elbows flare guard') where slug = 'guard'), 'and its dose, so the answer may quote it');
reset role;

select * from finish();
rollback;
