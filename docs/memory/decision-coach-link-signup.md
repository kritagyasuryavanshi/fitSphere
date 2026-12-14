---
name: decision-coach-link-signup
type: decision
description: 2026-12-14: a coach's invite link lets a new athlete sign up during the invite-only beta, and coaches can copy a program or a week
updated: 2026-12-14
---

# Coach link sign-up and copy tools

The owner approved both on 2026-12-14. Migration `20270113000000_coach_link_and_copy.sql`.

- **Gate:** `complete_about_you` takes an optional `invite_code`. A code opens the gate only if it is active, its program is published, and its owner holds the coach role and is not suspended. The 18+ check runs first. Signing up does not join the program.
- **Limit:** one program's links admit 50 new accounts a day, in case a link leaks. Each one writes `signup_by_link` to `audit_log`, with ids and no email.
- **Way back:** the `join_code` cookie (httpOnly, one day) holds the code through the email link or Google, then the person returns to `/join/<code>`. Only a 32-hex code is accepted, so it cannot redirect elsewhere. Opening the email link in another browser loses the cookie, but that sign-in fails there anyway (PKCE).
- **Copy a program:** `copy_program` copies the draft into a new draft named "(copy)". Athletes, invite links and published versions are not copied.
- **Copy a week:** in the builder, to one week or all later weeks. It replaces what they hold, and asks first.
- **Live 2026-12-14** (#149): the migration went to production before the merge. The old web code works with the new function; the new code does not work with the old one.
- Test note: the local seed has `signups_open = true`, so browser tests do not meet the gate. The pgTAP test does, and the journey was run once by hand with it off.

See [[programs]], [[lesson-invite-gate-owner]] and [[decision-coach-all-sports]].
