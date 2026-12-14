---
name: session-29
type: session
description: 2026-12-14: phone tab bar fix checked in WebKit, Akash's home page feedback fixed, home page rebuilt for new visitors, first SEO base
updated: 2026-12-14
date: 2026-12-14
pc: kritagya
---

Follows [[session-28]]. Touched: [[bug-phone-tab-bar]], [[feedback-akash-home]], [[decision-home-finder]].

## Done
- Phone tab bar (#144) merged and live. WebKit check on this PC: every tab opens its page.
- #147, merged and live, holds the rest (it replaced #145 and #146): tab labels at 320 px, the phone mockups and lesson tiles, the new home page, site search and the SEO base.
- Installed for this PC: the `find-skills` skill and the Context7 MCP server.

## Bugs and errors
- The home page showed placeholder (sample) lessons. It now shows reviewed ones only.
- Search called FitSphere's own lessons "Coach-verified", against decision D1. Fixed.

## Needs you
- Try the live tab bar in Safari on an iPhone.
- Buy a domain before any SEO push, then add it to Google Search Console.
- Decide when sign-up opens beyond invites: until then a new visitor cannot start a plan.

## Next
- Form check Phase 2: the owner films 10 clips per movement.

Later the same day: coach platform research, see [[decision-coach-all-sports]], and the owner dashboard, see [[decision-owner-dashboard]].

## In progress: coach link sign-up and copy tools
Branch `feat/coach-link-and-copy`, no PR yet, nothing live. Migration `20270113000000_coach_link_and_copy.sql` must reach production before the code ([[decision-owner-dashboard]] has the same order).
- Built: a coach's invite link opens the beta gate (a `join_code` cookie carries it through sign-up), copy a program, copy a week in the builder.
- Left: browser tests for the sign-up journey and both copy tools, one run with `signups_open = false` (local seed has it open, so browser tests skip the gate), `npm run verify`, a Codex review, a decision note, the PR, then the owner's yes.
