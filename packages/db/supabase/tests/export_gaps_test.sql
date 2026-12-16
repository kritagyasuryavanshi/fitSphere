-- Review fix: "Download my data" lists bookings (both sides), the coach's debts, and the reports a person filed.
-- A report about someone stays out of their file, so the reporter stays private.
begin;
select plan(12);

insert into auth.users (id, email, email_confirmed_at) values
  ('fe000000-0000-0000-0000-0000000000c1', 'xg-vikram@t.test', now()),
  ('fe000000-0000-0000-0000-0000000000a1', 'xg-kabir@t.test', now()),
  ('fe000000-0000-0000-0000-0000000000a2', 'xg-neha@t.test', now());
insert into public.user_roles (user_id, role) values ('fe000000-0000-0000-0000-0000000000c1', 'coach');
insert into public.coach_profiles (coach_id, headline, status, agreement_version) values
  ('fe000000-0000-0000-0000-0000000000c1', 'Boxing', 'live', public.current_coach_agreement());
insert into public.engagements (id, athlete_id, coach_id, package_title, package_kind, price_paise, fee_bps, start_date, days_per_week, status, share_data) values
  ('fe100000-0000-0000-0000-0000000000e1', 'fe000000-0000-0000-0000-0000000000a1', 'fe000000-0000-0000-0000-0000000000c1', 'One session', 'single', 150000, 1500,
   public.india_today(), 1, 'active', false);
insert into public.bookings (engagement_id, coach_id, athlete_id, starts_at, ends_at, status) values
  ('fe100000-0000-0000-0000-0000000000e1', 'fe000000-0000-0000-0000-0000000000c1', 'fe000000-0000-0000-0000-0000000000a1',
   now() + interval '2 days', now() + interval '2 days 1 hour', 'confirmed');
insert into public.orders (id, engagement_id, amount_paise, fee_bps, kind, period_start, period_end, provider_order_id, status, paid_at) values
  ('fe200000-0000-0000-0000-0000000000e1', 'fe100000-0000-0000-0000-0000000000e1', 150000, 1500, 'first', public.india_today(), public.india_today(), 'order_xg1', 'paid', now());
insert into public.payments (id, order_id, provider_payment_id, amount_paise, currency, status, captured_at) values
  ('fe300000-0000-0000-0000-0000000000e1', 'fe200000-0000-0000-0000-0000000000e1', 'pay_xg1', 150000, 'INR', 'captured', now());
insert into public.payouts (id, payment_id, coach_id, gross_paise, fee_paise, net_paise, hold_until, status) values
  ('fe400000-0000-0000-0000-0000000000e1', 'fe300000-0000-0000-0000-0000000000e1', 'fe000000-0000-0000-0000-0000000000c1', 150000, 22500, 127500, now(), 'processed');
insert into public.coach_debts (coach_id, payout_id, amount_paise, note) values
  ('fe000000-0000-0000-0000-0000000000c1', 'fe400000-0000-0000-0000-0000000000e1', 38250, 'suspension refund after the payout');
insert into public.reports (reporter_id, target_kind, target_id, reason, note, status, resolved_by) values
  ('fe000000-0000-0000-0000-0000000000a2', 'coach', 'fe000000-0000-0000-0000-0000000000c1', 'spam', 'Kept messaging me', 'resolved', 'fe000000-0000-0000-0000-0000000000c1');

create function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on all functions in schema pg_temp to authenticated, anon;
set local role authenticated;

select pg_temp.as_user('fe000000-0000-0000-0000-0000000000a1');
select is(jsonb_array_length(public.export_my_data() -> 'bookings'), 1, 'the athlete file lists their booking');
select is(public.export_my_data() #>> '{bookings,0,status}', 'confirmed', 'with its status');
select is(public.export_my_data() #>> '{bookings,0,role}', 'client', 'as the client');

select pg_temp.as_user('fe000000-0000-0000-0000-0000000000c1');
select is(public.export_my_data() #>> '{bookings,0,role}', 'coach', 'the coach file lists the booking as the coach');
select is(public.export_my_data() #>> '{coach_debts,0,amount_paise}', '38250', 'the coach file lists their debt');
select is(public.export_my_data() #>> '{coach_debts,0,note}', 'suspension refund after the payout', 'with the note the coach can already read');
select is(jsonb_array_length(public.export_my_data() -> 'reports_filed'), 0, 'a report about the coach stays out of their file');
select ok(public.export_my_data()::text not like '%fe000000-0000-0000-0000-0000000000a2%' and public.export_my_data()::text not like '%Kept messaging me%',
  'nothing in the coach file names the reporter or their words');

select pg_temp.as_user('fe000000-0000-0000-0000-0000000000a2');
select is(public.export_my_data() #>> '{reports_filed,0,note}', 'Kept messaging me', 'the reporter file lists their report');
select ok(not (public.export_my_data() #> '{reports_filed,0}') ? 'resolved_by', 'who resolved it stays out');
select is(jsonb_array_length(public.export_my_data() -> 'bookings'), 0, 'someone else''s booking stays out');
select is(jsonb_array_length(public.export_my_data() -> 'coach_debts'), 0, 'someone else''s debt stays out');

select * from finish();
rollback;
