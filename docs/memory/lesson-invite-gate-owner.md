---
name: lesson-invite-gate-owner
type: lesson
description: 2026-12-02: the invite gate has no exception, so every account, the owner's included, must be on beta_invites before sign-up step 1
updated: 2026-12-02
---

Areas: [[route-guards]], [[db]]. Found in [[session-19]].

The M6-15 invite gate in `complete_step1` refuses anyone whose email is not in `public.beta_invites`, unless `app_settings.signups_open` is true. Being admin does not help, because the gate runs before the profile has a date of birth.

On 2026-12-02 the owner signed in on production and got "FitSphere is invite only for now". The fix was one insert in the Supabase SQL editor:

```sql
insert into public.beta_invites (email) values ('<owner email>') on conflict (email) do nothing;
```

How to apply: when a new environment or a new admin starts, invite that address first. Testers get invited on `/admin/people`.
