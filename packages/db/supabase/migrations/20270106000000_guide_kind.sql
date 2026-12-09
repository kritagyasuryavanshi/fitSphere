-- New-user path M4 (docs/plans/new-user-path.md, section 4): nutrition guides are a lesson kind of their own.
-- The enum value is added here and used in the next migration, because a new enum value is usable only after commit.
alter type public.content_kind add value if not exists 'guide';
insert into public.disciplines (category_id, slug, name, sort) values ('sc', 'nutrition', 'Nutrition', 6)
on conflict (category_id, slug) do nothing;
