-- Optional effort and undo for sets (20270121000000_optional_effort.sql).
begin;
select plan(29);

insert into auth.users (id, email, email_confirmed_at) values
  ('a7000000-0000-0000-0000-0000000000a1', 'coach-oe@t.test', now()),
  ('c7000000-0000-0000-0000-0000000000c1', 'neha-oe@t.test', now()),
  ('d7000000-0000-0000-0000-0000000000d1', 'kabir-oe@t.test', now());
insert into public.user_roles (user_id, role) values ('a7000000-0000-0000-0000-0000000000a1', 'coach');
update public.profiles set display_name = 'Neha', date_of_birth = '1996-02-02' where id = 'c7000000-0000-0000-0000-0000000000c1';
update public.profiles set display_name = 'Kabir', date_of_birth = '1998-06-12' where id = 'd7000000-0000-0000-0000-0000000000d1';
insert into public.athlete_basics (user_id, days_per_week) values ('c7000000-0000-0000-0000-0000000000c1', 4), ('d7000000-0000-0000-0000-0000000000d1', 4);

create temp table ids (name text primary key, v text);
grant all on ids to authenticated;
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into ids select 'p', public.create_program('Effort Test', 'gym');
select public.save_program_draft((select v from ids where name = 'p')::uuid, 'Effort Test', '', 4, jsonb_build_array(
  jsonb_build_object('week', 1, 'day', 1, 'title', 'Upper A', 'items', jsonb_build_array(
    jsonb_build_object('item', (select id from public.content_items where slug = 'barbell-bench-press'), 'type', 'sets', 'sets', 3, 'reps', 8),
    jsonb_build_object('item', (select id from public.content_items where slug = 'push-up'), 'type', 'sets', 'sets', 3, 'reps', 10)))));
select public.publish_program((select v from ids where name = 'p')::uuid);
insert into ids select 'code', public.program_invite((select v from ids where name = 'p')::uuid);
-- Both athletes follow the same session, so only the account tells their sets apart.
select set_config('request.jwt.claims', '{"sub":"d7000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select public.join_program((select v from ids where name = 'code'));
select set_config('request.jwt.claims', '{"sub":"c7000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select public.join_program((select v from ids where name = 'code'));
reset role;
insert into ids select 's', s.id from public.program_sessions s join public.program_versions v on v.id = s.version_id
  where v.program_id = (select v from ids where name = 'p')::uuid and v.published_at is not null;
set local role authenticated;

select lives_ok(format($$ select public.log_set(%L, public.india_today(), 1, 1, 8, 50, null) $$, (select v from ids where name = 's')), 'a set saves without effort');
select is((select rpe from public.set_logs), null::smallint, 'and the effort stays empty, never guessed');
select is((select count(*)::int from public.hard_sets_per_muscle('c7000000-0000-0000-0000-0000000000c1', public.india_today(), public.india_today())), 0, 'a set without effort is not a hard set');
select public.log_set((select v from ids where name = 's')::uuid, public.india_today(), 1, 1, 8, 50, 8);
select is((select count(*)::int || '|' || max(rpe) from public.set_logs), '1|8', 'adding the effort later changes the same set');
select throws_ok(format($$ select public.log_set(%L, public.india_today(), 1, 1, 8, 50, 11) $$, (select v from ids where name = 's')), '22023', 'bad_log', 'a wrong effort is still refused');

-- Undo.
select public.log_set((select v from ids where name = 's')::uuid, public.india_today(), 1, 2, 8, 50, null);
select public.undo_set((select v from ids where name = 's')::uuid, public.india_today(), 1, 2);
select is((select string_agg(set_no::text, ',') from public.set_logs), '1', 'undo removes that set only');
select lives_ok(format($$ select public.undo_set(%L, public.india_today(), 1, 2) $$, (select v from ids where name = 's')), 'undoing twice is harmless');

-- Kabir follows the same session and cannot touch Neha's set.
select set_config('request.jwt.claims', '{"sub":"d7000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select public.undo_set((select v from ids where name = 's')::uuid, public.india_today(), 1, 1);
select set_config('request.jwt.claims', '{"sub":"c7000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.set_logs), 1, 'another athlete cannot undo it');

select public.undo_set((select v from ids where name = 's')::uuid, public.india_today(), 1, 1);
select is((select count(*)::int from public.item_logs), 0, 'undoing the only set leaves no empty exercise');
select is((select count(*)::int from public.session_logs), 0, 'and no empty session to continue');

-- change_set: the check for another phone's numbers and the write are one step.
create function pg_temp.change(change jsonb, seen jsonb, n int default 1) returns jsonb language sql as
  $$ select public.change_set((select v from ids where name = 's')::uuid, public.india_today(), 1, n, change, seen) $$;
select is(pg_temp.change('{"reps":8,"loadKg":50,"rpe":null}', '[null]'), null, 'a new set saves when nothing was there');
insert into ids select 'row', ctid::text from public.set_logs;
select is(pg_temp.change('{"reps":8,"loadKg":50.0,"rpe":null}', '[null]'), null, 'sent again after a lost answer, it is the same set');
select is((select ctid::text from public.set_logs), (select v from ids where name = 'row'), 'and the retry does not write the row again');
select is(pg_temp.change('{"reps":10,"loadKg":50,"rpe":null}', '[null]')->'theirs'->>'reps', '8', 'other numbers saved meanwhile come back, to be shown');
select is((select reps::int from public.set_logs where set_no = 1 and load_kg = 50), 8, 'and they are not overwritten');
select is(pg_temp.change(null, '[{"reps":9,"loadKg":50,"rpe":null}]')->'theirs'->>'reps', '8', 'an old undo does not remove a set changed since');
select is(pg_temp.change('{"reps":10,"loadKg":50,"rpe":7}', '[{"reps":8,"loadKg":50,"rpe":null}]'), null, 'a change saves once the numbers were seen');
select is(pg_temp.change(null, '[{"reps":10,"loadKg":50,"rpe":7}]'), null, 'and so does an undo');
select is(pg_temp.change('{"reps":10,"loadKg":50,"rpe":7}', '[{"reps":10,"loadKg":50,"rpe":7}]'), '{"theirs": null}'::jsonb, 'a set undone elsewhere does not come back by itself');
select throws_ok($$ select pg_temp.change('{"reps":999,"loadKg":50,"rpe":null}', '[null]') $$, '22023', 'bad_log', 'the limits still hold');
select ok(not has_function_privilege('anon', 'public.change_set(uuid, date, int, int, jsonb, jsonb)', 'execute'), 'guests cannot change a set');

-- A finished session keeps its sets: they can be corrected, not removed.
select public.log_set((select v from ids where name = 's')::uuid, public.india_today(), 2, 1, 10, null, null);
select public.finish_session((select v from ids where name = 's')::uuid, public.india_today());
select is(pg_temp.change(null, '[{"reps":10,"loadKg":50,"rpe":7}]'), null, 'an undo sent again after finishing is already done');
select lives_ok(format($$ select public.undo_set(%L, public.india_today(), 1, 1) $$, (select v from ids where name = 's')), 'and so is a direct undo of a set already gone');
select throws_ok(format($$ select public.undo_set(%L, public.india_today(), 2, 1) $$, (select v from ids where name = 's')), '22023', 'already_finished', 'a finished session cannot lose a set');
select throws_ok(format($$ select public.change_set(%L, public.india_today(), 2, 1, null, '[{"reps":10,"loadKg":null,"rpe":null}]') $$, (select v from ids where name = 's')), '22023', 'already_finished', 'not through change_set either');
select is((select count(*)::int from public.set_logs), 1, 'so the set is still there');

select ok(not has_function_privilege('anon', 'public.undo_set(uuid, date, int, int)', 'execute'), 'guests cannot undo');
-- Refused outright, or no row matches: which one depends on the default grants of the database.
do $$ begin delete from public.set_logs; exception when insufficient_privilege then null; end $$;
select is((select count(*)::int from public.set_logs), 1, 'and an athlete cannot delete a set directly');
select is((select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'set_logs' and column_name = 'reps'), 'NO', 'reps are still required');
select * from finish();
rollback;
