-- How-to-perform: save_content_demo stores the clip window, key positions and do/don't pairs.
begin;
select plan(11);

insert into auth.users (id, email, email_confirmed_at) values
  ('c0000000-0000-0000-0000-00000000000c', 'c@t.test', now()),
  ('d0000000-0000-0000-0000-00000000000d', 'd@t.test', now());
insert into public.user_roles (user_id, role) values
  ('c0000000-0000-0000-0000-00000000000c', 'coach'), ('d0000000-0000-0000-0000-00000000000d', 'coach');

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);

insert into ids select 'squat', public.save_content_draft(null, (select id from public.disciplines where category_id = 'gym' and slug = 'legs'),
  'exercise', 'Demo squat', '', 'beginner', null, '{}', '{}', 'dQw4w9WgXcQ', '', '', '{}', array['quads', 'glutes'], '{}');

select lives_ok(format($$ select public.save_content_demo(%L, 42, 48,
  '[{"label":" Start ","cue":"Feet shoulder width.","at":42},{"label":"","cue":"dropped"},{"label":"Bottom","cue":"Hips below knees.","at":45.7}]',
  '[{"wrong":"Knees cave in.","right":"Push knees out over toes."},{"wrong":" ","right":" "}]') $$, (select id from ids where name = 'squat')),
  'the author saves the demo');
select is((select video_start || '-' || video_end from public.content_items where id = (select id from ids where name = 'squat')), '42-48', 'the clip window is stored');
select is((select positions from public.content_items where id = (select id from ids where name = 'squat')),
  '[{"label":"Start","cue":"Feet shoulder width.","at":42},{"label":"Bottom","cue":"Hips below knees.","at":45}]'::jsonb, 'positions are trimmed, blank ones dropped, seconds whole');
select is((select jsonb_array_length(faults) from public.content_items where id = (select id from ids where name = 'squat')), 1, 'blank do/don''t pairs are dropped');

select lives_ok(format($$ select public.save_content_demo(%L, null, null, '[]', '[]') $$, (select id from ids where name = 'squat')), 'the demo can be cleared');
select is((select video_end from public.content_items where id = (select id from ids where name = 'squat')), null, 'no clip window means the whole video');

select throws_ok(format($$ select public.save_content_demo(%L, 50, 40, '[]', '[]') $$, (select id from ids where name = 'squat')), '22023', 'bad_clip', 'the end must come after the start');
select throws_ok(format($$ select public.save_content_demo(%L, 0, 300, '[]', '[]') $$, (select id from ids where name = 'squat')), '22023', 'bad_clip', 'a clip is at most 2 minutes');
select throws_ok(format($$ select public.save_content_demo(%L, null, null, '[{"label":"a"},{"label":"b"},{"label":"c"},{"label":"d"},{"label":"e"}]', '[]') $$, (select id from ids where name = 'squat')),
  '22023', 'bad_demo', 'at most 4 key positions');
select throws_ok(format($$ select public.save_content_demo(%L, null, null, '{"label":"a"}', '[]') $$, (select id from ids where name = 'squat')), '22023', 'bad_demo', 'positions must be a list');

select set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
select throws_ok(format($$ select public.save_content_demo(%L, null, null, '[]', '[]') $$, (select id from ids where name = 'squat')), '42501', 'not_author', 'another coach cannot change it');

select * from finish();
rollback;
