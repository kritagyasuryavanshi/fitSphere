-- S&C tiles show a muscle map, so every S&C exercise names the muscles it works. Nutrition articles have none.
begin;
select plan(2);

select is(
  (select count(*)::int from public.content_items i join public.disciplines d on d.id = i.discipline_id
   where d.category_id = 'sc' and d.slug <> 'nutrition' and i.status = 'published'
     and not exists (select 1 from public.content_muscles m where m.item_id = i.id)),
  0, 'every published S&C exercise has muscles');

select is(
  (select count(*)::int from public.content_items i join public.disciplines d on d.id = i.discipline_id
   where d.category_id = 'sc' and i.status = 'published'
     and (select count(*) from public.content_muscles m where m.item_id = i.id and m.is_primary) > 1),
  0, 'no S&C exercise has more than one primary muscle');

select * from finish();
rollback;
