---
name: decision-owner-dashboard
type: decision
description: 2026-12-14: the owner's dashboard at /admin shows totals, waiting work and each coach, with owner links on phones
updated: 2026-12-14
---

# Owner dashboard

The owner asked how to manage the business as admin, and approved building a dashboard.

- `/admin` shows sign-ups, who trained in 7 days, coaches, unused invites, what waits for a decision, and one row per coach.
- Migration `20270112000000_admin_overview.sql`: `admin_overview()` and `admin_coaches()`. Admins only, read only. They return totals and the coach's name, never an athlete's name, log or health data.
- **Live 2026-12-14** (#148): the migration went to production first, then the merge. Without the migration `/admin` shows the error page, and an admin-only account lands there after sign-in.
- The admin pages have their own links (Owner badge), on phones too. Coach pages link to them with "Owner"; the account page has "Owner dashboard".
- Not built: trends against the week before, income (waits for payments, [[marketplace]]), and paging past 200 coaches.
- Codex review: `gpt-6-astra` is not available on this PC's ChatGPT account, so `gpt-6-luna` reviewed it. Two findings: the release order above, and future sign-up dates (rejected: nobody can write `profiles.created_at`).
- Lesson: run the sign-up browser tests on port 3000. The local email links allow only that port.

Next idea, not approved: tools per coach type. Boxing, gym (muscle building) and strength (powerlifting) coaches each work in their own field. See [[decision-coach-all-sports]].
