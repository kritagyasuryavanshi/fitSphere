-- "My athletes only" videos: who may add one, who may watch, and what stays out of the public library.
begin;
select plan(35);

insert into auth.users (id, email, email_confirmed_at) values
  ('c1000000-0000-0000-0000-0000000000c1', 'cv-coach@t.test', now()),
  ('c1000000-0000-0000-0000-0000000000c2', 'cv-other@t.test', now()),
  ('c1000000-0000-0000-0000-0000000000a1', 'cv-athlete@t.test', now()),
  ('c1000000-0000-0000-0000-0000000000a2', 'cv-stranger@t.test', now()),
  ('c1000000-0000-0000-0000-0000000000a3', 'cv-left@t.test', now()),
  ('c1000000-0000-0000-0000-0000000000d1', 'cv-admin@t.test', now()),
  ('c1000000-0000-0000-0000-0000000000d2', 'cv-reviewer@t.test', now());
insert into public.user_roles (user_id, role) values
  ('c1000000-0000-0000-0000-0000000000c1', 'coach'), ('c1000000-0000-0000-0000-0000000000c2', 'coach'),
  ('c1000000-0000-0000-0000-0000000000d1', 'admin'), ('c1000000-0000-0000-0000-0000000000d2', 'reviewer');
update public.profiles set date_of_birth = '1990-01-01' where id = 'c1000000-0000-0000-0000-0000000000a1';

create function pg_temp.as_user(uid text) returns void language sql as $$ select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', uid), true) $$;
create function pg_temp.boxing() returns uuid language sql as $$ select id from public.disciplines where category_id = 'boxing' and slug = 'defence' $$;
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated, anon;
create function pg_temp.id(n text) returns uuid language sql as $$ select id from ids where name = n $$;

-- Saving a video for my athletes.
set local role anon;
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), 'Slip', 'dQw4w9WgXcQ') $$, '42501', null, 'a guest cannot save a video');
set local role authenticated;
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), 'Slip', 'dQw4w9WgXcQ') $$, '42501', 'not_coach', 'nor can an athlete');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), ' ', 'dQw4w9WgXcQ') $$, '22023', 'title_required', 'a title is needed');
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), 'Slip', null) $$, '22023', 'video_required', 'a video is needed');
select throws_ok($$ select public.save_coach_video(gen_random_uuid(), 'Slip', 'dQw4w9WgXcQ') $$, '22023', 'bad_discipline', 'a real sport is needed');
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), 'Slip', 'not-an-id') $$, '23514', null, 'a real YouTube id is needed');
select lives_ok($$ insert into ids values ('v1', public.save_coach_video(pg_temp.boxing(), 'Slip my way', 'dQw4w9WgXcQ')) $$, 'a video is saved');
select lives_ok($$ insert into ids values ('v2', public.save_coach_video(pg_temp.boxing(), 'Not used', 'dQw4w9WgXcQ')) $$, 'and another');
select throws_ok($$ select public.submit_content(pg_temp.id('v1')) $$, '22023', 'not_editable', 'it never goes to public review');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c2');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'another coach does not see it');

-- Only its author puts it in a program.
insert into ids values ('p2', public.create_program('Other plan', 'boxing'));
select throws_ok($$ select public.save_program_draft(pg_temp.id('p2'), 'Other plan', '', 1, jsonb_build_array(jsonb_build_object('week', 1, 'day', 1, 'title', 'A',
  'items', jsonb_build_array(jsonb_build_object('item', pg_temp.id('v1'), 'type', 'time', 'seconds', 300))))) $$, '22023', 'item_not_published', 'another coach cannot add it to a program');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
insert into ids values ('p1', public.create_program('My plan', 'boxing'));
select lives_ok($$ select public.save_program_draft(pg_temp.id('p1'), 'My plan', '', 1, jsonb_build_array(jsonb_build_object('week', 1, 'day', 1, 'title', 'A',
  'items', jsonb_build_array(jsonb_build_object('item', pg_temp.id('v1'), 'type', 'time', 'seconds', 300))))) $$, 'the author adds it to a program');

reset role;
insert into public.enrollments (program_id, athlete_id, start_date, status) values
  (pg_temp.id('p1'), 'c1000000-0000-0000-0000-0000000000a1', current_date, 'active'),
  (pg_temp.id('p1'), 'c1000000-0000-0000-0000-0000000000a3', current_date, 'left');
set local role authenticated;
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'an athlete does not see it while the program is a draft');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select lives_ok($$ select public.publish_program(pg_temp.id('p1')) $$, 'the program publishes');

-- Watching.
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select is((select title from public.content_items where id = pg_temp.id('v1')), 'Slip my way', 'the athlete in the program sees it');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v2')), 0, 'but not a video outside the program');
select lives_ok($$ select public.save_lift_max(pg_temp.id('v1'), 100) $$, 'a best lift can be saved for the coach''s own exercise');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a3');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'an athlete who left does not see it');
reset role;
with l as (insert into public.session_logs (athlete_id, session_id, program_id, on_date, category_id)
  select 'c1000000-0000-0000-0000-0000000000a3', s.id, v.program_id, current_date, 'boxing'
  from public.program_sessions s join public.program_versions v on v.id = s.version_id where v.program_id = pg_temp.id('p1') and v.published_at is not null returning id)
insert into public.item_logs (log_id, position, item_id, type, technique, effort) select id, 1, pg_temp.id('v1'), 'time', 3, 5 from l;
set local role authenticated;
select is((select title from public.content_items where id = pg_temp.id('v1')), 'Slip my way', 'but the name stays on what they trained');
select is(public.in_my_program(pg_temp.id('v1')), false, 'which does not open the video');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a2');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'a stranger does not see it');
select throws_ok($$ select public.report_content('video', pg_temp.id('v1')::text, 'spam') $$, '22023', 'not_found', 'or report it');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000d2');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'a reviewer does not see it');

-- Reports and removal.
set local role authenticated;
insert into ids select 'public', id from public.content_items where status = 'published' limit 1;
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000d1');
select throws_ok($$ select public.remove_video(pg_temp.id('public')) $$, '42501', 'not_allowed', 'a lesson for everyone is not removed this way');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.remove_video(pg_temp.id('v1')) $$, '42501', 'not_allowed', 'an athlete cannot remove it');
select lives_ok($$ select public.report_content('video', pg_temp.id('v1')::text, 'unsafe_advice') $$, 'an athlete reports it');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select * from public.admin_videos() $$, '42501', 'admins only', 'a coach cannot open the owner''s list');
select lives_ok($$ select public.remove_video(pg_temp.id('v2')) $$, 'the coach removes an unused video');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v2')), 0, 'and the row is gone');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000d1');
select is((select count(*)::int from public.admin_videos() v where v.id = pg_temp.id('v1')), 1, 'the owner sees it in the list');
select lives_ok($$ select public.remove_video(pg_temp.id('v1')) $$, 'the owner removes a video that is in use');
select is((select count(*)::int from public.reports where target_kind = 'video' and status = 'open'), 0, 'which closes its reports');
select is((select title || coalesce(video_id, '') from public.content_items where id = pg_temp.id('v1')), 'Slip my way', 'and keeps the name in the plan, without the video');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select public.save_content_draft(pg_temp.id('v1'), pg_temp.boxing(), 'drill', 'Slip my way', '', 'beginner', null,
  '{}', '{}', 'dQw4w9WgXcQ', '', '', '{}', '{}', '{}') $$, '22023', 'not_editable', 'the coach cannot put the video back through the lesson editor');
select throws_ok($$ select public.save_content_demo(pg_temp.id('v1'), 0, 10, '[]', '[]') $$, '22023', 'not_editable', 'nor change its clip');

select * from finish();
rollback;
