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

## Coach link sign-up and copy tools
Live (#149), migration first. See [[decision-coach-link-signup]].

## Strength coach tools, first step (2026-12-15)
The owner approved them. See [[decision-percent-loads]].

Seen on the way, not fixed: the server logs `Date.now()` while prerendering for `/join/[code]`. It is in CI since before #149, and the page works.

## Add greyed out in the builder (2026-12-15)
The owner could not add a drill on an iPhone. A week without a session disabled every Add, and the reason was off screen. Changing weeks did the same. Now Add uses the week's session, or starts one on day 1, and says so in a pop-up. Live (#151). Test: `apps/web/e2e/add-drill.spec.ts`. See [[programs]].

## Coach videos (2026-12-15)
The owner said adding a lesson was too complicated and approved free uploads. They were built, then taken out the same day: the owner has no card for storage and chose YouTube only. #153 keeps the short video form and videos for own athletes. See [[decision-coach-videos]].
