---
name: owner-decisions
type: area
description: Open items that wait on the owner, then the closed ones with their evidence
updated: 2026-12-22
---

## Open

- Should a coach's fixed `load_kg` beat the automatic +2.5 kg suggestion? Today the suggestion fills the load box first ([[session-33]]).
- Commit the `AI-COLLAB` paired-review tool and its rule, or keep it local to KRITAGYA ([[session-33]]).
- Rest between sets: the prescription has no rest for sets, so the logger uses 90 s with an "Add 30 s" button. Say if coaches should set rest per exercise in the builder ([[programs]], [[session-12]]).
- Sharing the date of birth with an enrolled athlete's coach follows the design ("onboarding data while enrolled"). Say if a coach should see age only.
- Before real emails use `/auth/confirm`: add a "Continue" page that POSTs, to stop login CSRF. Until then it is test-only ([[route-guards]]).
- Follow-up for M3/M5: check per-sport answers against option lists stored as data in `categories`, before coaches or the AI read them ([[M1-04-review]]).
- Before launch: a protected owner account. Today any admin can remove another admin's role; the audit log records it ([[M1-06]] review). Default applied: accepted for M1.
- People with no role: refused for now (default applied). It was to be revisited once a real suspend feature exists; that came with [[M4-18]] on 2026-11-24, so it is due.
- Submit buttons wait for the page script (hydration), so a tap is never sent twice. Trade-off: without the script nobody can sign in. Reviewers suggested server-side idempotency instead; sign-in also retries once on a duplicate. Keep or change ([[lesson-prod-build-e2e]]).
- Account deletion (M1-08, defaults applied): consent history is deleted with the account; the audit log keeps role events and an `account_deleted` event by id only; a sole admin cannot delete their own account (document a manual owner path). A lawyer should confirm the DPDP proof-of-consent position.
- Route map change: `/account` pages serve every signed-in person, not only athletes (M1-08 review).
- The mockup's "use my sport, level and goals in AI answers" switch is left out: it defaulted to on.
- The legal pages are live, but their text is a draft until the lawyer reviews it ([[O-07]], [[M6-02]]).
- A parental-consent step for under-18s, confirmed by a lawyer, comes after launch ([[decision-m6-launch]]).
- Approve the skills switch-off list from the /usage review (10 unused skills), or change it ([[tooling]]).
- `GITHUB_PERSONAL_ACCESS_TOKEN` for the github plugin: set on LENOVO; confirm it connects, rotate it, and do the same on WELCOME, or switch the plugin off ([[tooling]]).
- Switch off the unused plugins and remove the Neon connector ([[tooling]]). LENOVO's unused plugins went off in [[session-19]]; the Neon connector was still connected, in write mode, on 2026-12-22.
- Run the scoped git credential fix, then push `suryavanshi-claude` ([[lesson-gh-workflow-scope]]).
- Branch protection for `main`: it needed GitHub Pro or a public repo. The repo is public since 2026-11-21, so check if it can now be switched on for free. See [[ci]].
- [[O-02]]: in progress. Supabase, Vercel and Google sign-in work in production ([[env-production]]); the Anthropic account is not recorded as done.
- [[O-04]], [[O-05b]], [[O-06]], [[O-07]], [[O-08]] and [[O-12]] on the board.
- Before payments: the provider, business and GST registration, and the coach agreement ([[marketplace]]).
- Meal plans and calorie targets for fat-loss users ([[O-08]], [[decision-no-nutrition]]). Reviewed nutrition guides are live since 2026-12-09 ([[decision-new-user-path]]).
- Mobbin: only unofficial MCPs exist; needs a paid account. The owner must say "install mobbin-mcp".
- [[O-11]]: buy the domain (about ₹800 a year), then make a free Resend account. A lawyer review before the open beta, and a CA for GST before the marketplace ([[decision-m6-launch]]).

## Done, with the evidence

- Invites: a guest comes back to the invite after signing in ([[decision-coach-link-signup]], [[programs]]).
- Builder, two tabs overwriting a draft: a save from a stale tab is refused since 2026-12-17 (PR #169, [[session-29]]).
- Coach access to body metrics: decided with M3-11. The current coach sees body weight and height ([[session-13]]), through an invite enrollment only, not paid coaching ([[session-14]]).
- Merge PR #1 to #6: PRs #1 to #11 merged on 2026-11-13 (`TASKS.md`).
- Beta age limit: 18+, decided 2026-11-22 ([[decision-m6-launch]]) and built in PR #63.
- Minimum age for coaches: the same 18+ gate covers coaches, because a coach application needs sign-up step 1 (`require_step1` in the coach applications migration). It comes back if the gate is lifted ([[decision-no-age-limit]]).
- Stale emails: `claim_emails` drops anything older than 7 days (PR #37, [[session-13]]).
- Legal pages exist: `/legal/terms` and `/legal/privacy`, PR #39 ([[session-13]]).
- `AGENTS.md` and `.codex/hooks.json`: kept. Both are tracked in git.
- Consent history on account deletion and admin self-delete: settled by the M1-08 defaults listed above ([[M1-01]] review).
- [[O-09]]: the owner accepted the defaults for Q-01 to Q-15 on 2026-12-02 ([[decision-o09-defaults]]).
- Fee, refund and cancel terms, payout hold: set on 2026-11-20 ([[O-05]]; the terms are in `MEMORY.md`).
- Sentry account and error tracking (S0-08), and sign-in for real users (M6-11): done 2026-12-02 ([[session-19]]).
