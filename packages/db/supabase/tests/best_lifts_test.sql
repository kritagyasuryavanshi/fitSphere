-- Strength tools: loads as a percent of the best lift, the max an athlete enters, and best_lifts.
begin;
select plan(27);

insert into auth.users (id, email, email_confirmed_at)
select ('2f000000-0000-0000-0000-0000000000' || n)::uuid, 'lift-' || n || '@t.test', now() from unnest(array['c1', 'c2', 'a1', 'a2']) n;
insert into public.user_roles (user_id, role) values ('2f000000-0000-0000-0000-0000000000c1', 'coach'), ('2f000000-0000-0000-0000-0000000000c2', 'coach');
update public.profiles set display_name = 'Sam', date_of_birth = '1990-05-05' where id::text like '2f000000%';
insert into public.programs (id, coach_id, category_id, title, weeks) values
  ('2f100000-0000-0000-0000-000000000001', '2f000000-0000-0000-0000-0000000000c1', 'gym', 'Strength', 4),
  ('2f100000-0000-0000-0000-000000000002', '2f000000-0000-0000-0000-0000000000c2', 'gym', 'Other', 4);
insert into public.enrollments (program_id, athlete_id, start_date) values ('2f100000-0000-0000-0000-000000000001', '2f000000-0000-0000-0000-0000000000a1', public.india_today() - 60);

create function pg_temp.as_user(n text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '2f000000-0000-0000-0000-0000000000' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.item(s text) returns uuid language sql security definer as $$ select id from public.content_items where slug = s $$;
-- One set of an exercise, some days ago.
create function pg_temp.lift(program text, s text, days int, reps int, kg numeric) returns void language plpgsql security definer as $$
declare l uuid; i uuid;
begin
  insert into public.session_logs (athlete_id, program_id, on_date, category_id, title)
  values ('2f000000-0000-0000-0000-0000000000a1', ('2f100000-0000-0000-0000-00000000000' || program)::uuid, public.india_today() - days, 'gym', 'W') returning id into l;
  insert into public.item_logs (log_id, position, item_id, type) values (l, 1, pg_temp.item(s), 'sets') returning id into i;
  insert into public.set_logs (item_log_id, set_no, reps, load_kg, rpe) values (i, 1, reps, kg, 8);
end; $$;
create function pg_temp.best(s text, before date default null) returns text language sql as $$
  select kg || '|' || estimated || '|' || (public.india_today() - on_date) from public.best_lifts('2f000000-0000-0000-0000-0000000000a1', before) where item_id = pg_temp.item(s);
$$;

-- The prescription.
select ok(public.valid_prescription('sets', '{"sets":5,"reps":3,"load_pct":85}'), 'a percent load is valid');
select ok(public.valid_prescription('sets', '{"sets":5,"reps":3,"load_kg":80}') and public.valid_prescription('sets', '{"sets":5,"reps":3}'), 'kg and no load still are');
select ok(not public.valid_prescription('sets', '{"sets":5,"reps":3,"load_pct":85,"load_kg":80}'), 'kg and percent together are not');
select ok(not public.valid_prescription('sets', '{"sets":5,"reps":3,"load_pct":29}') and not public.valid_prescription('sets', '{"sets":5,"reps":3,"load_pct":101}'), 'the range is 30 to 100');
select ok(not public.valid_prescription('sets', '{"sets":5,"reps":3,"load_pct":82.5}') and not public.valid_prescription('sets', '{"sets":5,"reps":3,"load_pct":null}'), 'whole numbers only');
select ok(not public.valid_prescription('time', '{"seconds":60,"load_pct":80}'), 'only sets have a load');

-- Estimates from logs, while no max is entered.
set local role authenticated;
select pg_temp.as_user('a1');
select is(pg_temp.best('back-squat'), null, 'nothing logged, nothing known');
select pg_temp.lift('1', 'back-squat', 50, 5, 120);
select is(pg_temp.best('back-squat'), '140.0|true|50', '5 reps at 120 kg is about 140 for one');
select pg_temp.lift('1', 'back-squat', 49, 12, 119);
select pg_temp.lift('1', 'back-squat', 48, 0, 200);
select is(pg_temp.best('back-squat'), '140.0|true|50', 'sets over 10 reps and failed attempts do not count');
select pg_temp.lift('1', 'back-squat', 47, 1, 150);
select is(pg_temp.best('back-squat'), '150.0|false|47', 'one rep is the load itself, not an estimate');
select pg_temp.lift('1', 'pull-up', 47, 8, null);
select is(pg_temp.best('pull-up'), null, 'bodyweight has no best lift in kg');

-- A max the athlete enters wins over older logs, even when it is lower.
select lives_ok($$ select public.save_lift_max(pg_temp.item('back-squat'), 130) $$, 'the athlete enters a max');
select is(pg_temp.best('back-squat'), '130.0|false|0', 'it replaces older lifts, also when it is lower');
select lives_ok($$ select public.save_lift_max(pg_temp.item('back-squat'), 132.5) $$, 'a second entry that day');
select is((select count(*)::int || '|' || max(max_kg) from public.lift_maxes), '1|132.50', 'replaces the first');
select is(pg_temp.best('back-squat', public.india_today() - 40), '150.0|false|47', 'before a date: only what was known then');
select pg_temp.lift('1', 'back-squat', 0, 5, 130);
select is(pg_temp.best('back-squat'), '132.5|false|0', 'a later set of 5 does not raise an entered max by estimate');
select pg_temp.lift('1', 'back-squat', 0, 2, 135);
select is(pg_temp.best('back-squat'), '135.0|false|0', 'a heavier lift does');
select is(pg_temp.best('back-squat', public.india_today()), '132.5|false|0', 'today''s sets do not move today''s plan');
select throws_ok($$ select public.save_lift_max(pg_temp.item('back-squat'), 501) $$, '22023', 'bad_max', 'over 500 kg is refused');
select throws_ok($$ select public.save_lift_max(pg_temp.item('back-squat'), 0) $$, '22023', 'bad_max', 'zero is refused');
select throws_ok($$ select public.save_lift_max(gen_random_uuid(), 100) $$, '22023', 'bad_max', 'an unknown exercise is refused');
select throws_ok($$ insert into public.lift_maxes (athlete_id, item_id, max_kg) values ('2f000000-0000-0000-0000-0000000000a1', pg_temp.item('back-squat'), 1) $$, '42501', null, 'no direct writes');
select is((select public.export_my_data() -> 'lift_maxes' -> 0 ->> 'max_kg'), '132.50', 'the download includes it');

-- Who reads it.
select pg_temp.as_user('c1');
select is(pg_temp.best('back-squat'), '135.0|false|0', 'their coach sees the best lift');
select pg_temp.as_user('c2');
select is(pg_temp.best('back-squat'), null, 'another coach does not');
select pg_temp.as_user('a2');
select is((select count(*)::int from public.lift_maxes) || coalesce(pg_temp.best('back-squat'), ''), '0', 'nor does another athlete');

select * from finish();
rollback;
