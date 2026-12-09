-- New-user path M5: the global daily cap and the new answer kinds (20270107000000_ai_hybrid.sql).
begin;
select plan(6);

insert into auth.users (id, email, email_confirmed_at) values ('b7000000-0000-0000-0000-0000000000a1', 'ai-hybrid@t.test', now());
update public.profiles set date_of_birth = '1995-01-01' where id = 'b7000000-0000-0000-0000-0000000000a1';
create function pg_temp.as_user(uid text) returns void language sql as $$ select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', uid), true) $$;

-- The Gemini free tier allows 20 requests a day per project; 15 leaves room for checks (20270110000000_ai_cap_15.sql).
select is(public.ai_global_daily_cap(), 15, 'the global cap fits the free-tier quota');

-- Fill today's global cap with other people's questions (straight in, as the table owner).
insert into auth.users (id, email, email_confirmed_at)
  select ('b7000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid, 'cap' || n || '@t.test', now() from generate_series(1, 40) n;
insert into public.ai_questions (user_id, question, status)
  select ('b7000000-0000-0000-0001-' || lpad((1 + n % 40)::text, 12, '0'))::uuid, 'q', 'answered' from generate_series(1, public.ai_global_daily_cap() - 1) n;

set local role authenticated;
select pg_temp.as_user('b7000000-0000-0000-0000-0000000000a1');
select lives_ok($$ select public.reserve_ai_question('How do I start boxing?') $$, 'the last place under the cap is taken');
select throws_ok($$ select public.reserve_ai_question('And the jab?') $$, '22023', 'ai_busy', 'past the global cap, the guide is busy today');
reset role;

-- A failed question gives its place back to everyone.
update public.ai_questions set status = 'failed' where user_id = 'b7000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select pg_temp.as_user('b7000000-0000-0000-0000-0000000000a1');
select lives_ok($$ select public.reserve_ai_question('And the jab?') $$, 'a failed question does not count toward the cap');
reset role;

select lives_ok($$ update public.ai_questions set kind = 'general' where id = (select id from public.ai_questions limit 1) $$, 'general is a kind');
select throws_ok($$ update public.ai_questions set kind = 'gossip' where id = (select id from public.ai_questions limit 1) $$, '23514', null, 'an unknown kind is refused');

select * from finish();
rollback;
