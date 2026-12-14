-- Uploaded videos and "my athletes only" videos: who may upload, who may watch, and what stays out of the public library.
begin;
select plan(46);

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

-- Starting an upload.
set local role anon;
select throws_ok($$ select public.start_video_upload(1000, 10) $$, '42501', null, 'a guest cannot start an upload');
set local role authenticated;
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.start_video_upload(1000, 10) $$, '42501', 'not_coach', 'an athlete cannot start an upload');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select public.start_video_upload(20000001, 10) $$, '22023', 'bad_video', 'a file over 20 MB is refused');
select throws_ok($$ select public.start_video_upload(0, 10) $$, '22023', 'bad_video', 'an empty file is refused');
select throws_ok($$ select public.start_video_upload(1000, 62) $$, '22023', 'bad_video', 'a video over a minute is refused');
select lives_ok($$ insert into ids values ('u1', public.start_video_upload(5000000, 42)) $$, 'a coach starts an upload');
select throws_ok($$ select * from public.uploaded_videos $$, '42501', null, 'nobody reads the uploads table directly');

-- Saving a video for my athletes.
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), ' ', pg_temp.id('u1'), null) $$, '22023', 'title_required', 'a title is needed');
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), 'Slip', null, null) $$, '22023', 'video_required', 'a video is needed');
select throws_ok($$ select public.save_coach_video(gen_random_uuid(), 'Slip', pg_temp.id('u1'), null) $$, '22023', 'bad_discipline', 'a real sport is needed');
select lives_ok($$ insert into ids values ('v1', public.save_coach_video(pg_temp.boxing(), 'Slip my way', pg_temp.id('u1'), null)) $$, 'an uploaded video is saved');
select lives_ok($$ insert into ids values ('v2', public.save_coach_video(pg_temp.boxing(), 'From YouTube', null, 'dQw4w9WgXcQ')) $$, 'a YouTube link works too');
select throws_ok($$ select public.submit_content(pg_temp.id('v1')) $$, '22023', 'not_editable', 'it never goes to public review');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c2');
select throws_ok($$ select public.save_coach_video(pg_temp.boxing(), 'Stolen', pg_temp.id('u1'), null) $$, '22023', 'bad_upload', 'another coach cannot use my upload');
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
select is(public.video_file(pg_temp.id('v1')), pg_temp.id('u1'), 'the author watches it');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select is((select title from public.content_items where id = pg_temp.id('v1')), 'Slip my way', 'the athlete in the program sees it');
select is(public.video_file(pg_temp.id('v1')), pg_temp.id('u1'), 'and watches it');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v2')), 0, 'but not a video outside the program');
select lives_ok($$ select public.save_lift_max(pg_temp.id('v1'), 100) $$, 'a best lift can be saved for the coach''s own exercise');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a3');
select is(public.video_file(pg_temp.id('v1')), null::uuid, 'an athlete who left no longer watches it');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'or sees it, so a YouTube one closes too');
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
select is(public.video_file(pg_temp.id('v1')), null::uuid, 'and cannot watch it');
select throws_ok($$ select public.report_content('video', pg_temp.id('v1')::text, 'spam') $$, '22023', 'not_found', 'or report it');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000d2');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v1')), 0, 'a reviewer does not see it');
set local role anon;
select is(public.video_file(pg_temp.id('v1')), null::uuid, 'a guest cannot watch it');

-- Reports and removal.
set local role authenticated;
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.remove_video(pg_temp.id('v1')) $$, '42501', 'not_allowed', 'an athlete cannot remove it');
select lives_ok($$ select public.report_content('video', pg_temp.id('v1')::text, 'unsafe_advice') $$, 'an athlete reports it');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select * from public.admin_videos() $$, '42501', 'admins only', 'a coach cannot open the owner''s list');
select lives_ok($$ select public.remove_video(pg_temp.id('v2')) $$, 'the coach removes an unused video');
select is((select count(*)::int from public.content_items where id = pg_temp.id('v2')), 0, 'and the row is gone');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000d1');
select is((select count(*)::int from public.admin_videos() v where v.id = pg_temp.id('v1')), 1, 'the owner sees it in the list');
select is(public.admin_video_bytes(), 5000000::bigint, 'and the space used');
select lives_ok($$ select public.remove_video(pg_temp.id('v1')) $$, 'the owner removes a video that is in use');
select is((select count(*)::int from public.reports where target_kind = 'video' and status = 'open'), 0, 'which closes its reports');
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000a1');
select is(public.video_file(pg_temp.id('v1')), null::uuid, 'nobody watches it any more');

-- Storage: full, and the files left to delete.
reset role;
insert into public.uploaded_videos (coach_id, bytes, seconds, created_at) select null, 20000000, 60, now() from generate_series(1, 449);
set local role authenticated;
select pg_temp.as_user('c1000000-0000-0000-0000-0000000000c1');
select throws_ok($$ select public.start_video_upload(20000000, 60) $$, '22023', 'storage_full', 'uploads stop at 9 GB, before the free space ends');
select throws_ok($$ select public.videos_to_delete() $$, '42501', null, 'only the server lists files to delete');
reset role;
delete from public.uploaded_videos where coach_id is null;
update public.uploaded_videos set created_at = now() - interval '2 days' where id = pg_temp.id('u1');
select is((select count(*)::int from public.videos_to_delete() d where d = pg_temp.id('u1')), 1, 'a file no lesson uses is deleted after a day');

select * from finish();
rollback;
