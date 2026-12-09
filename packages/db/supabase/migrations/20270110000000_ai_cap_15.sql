-- The Gemini free tier allows 20 requests a day per project for gemini-3.8-flash (seen 2026-12-09), not the 200 the
-- cap assumed. 15 leaves room for the owner's checks. shortcut: a fixed number; raise it with a migration on a paid plan.
create or replace function public.ai_global_daily_cap()
returns int
language sql
immutable
set search_path = ''
as $$
  select 15;
$$;
