---
name: bug-phone-tab-bar
type: bug
status: fixed
description: 2026-12-14: on iPhones the bottom tab bar sometimes froze and ignored taps; now fixed, clear of the home bar, marks a tap at once; visitors get a tab bar too
updated: 2026-12-14
---

The owner reported (2026-12-14) that on a phone the bottom tab bar sometimes glitched, stuck and took no taps.

Causes found in the code (not reproduced on a real iPhone; no WebKit was available to the session):
- The bar was `position: sticky` at the end of the body. iOS Safari moves a sticky bar late while its own toolbar shrinks or grows, and taps can miss it then.
- The viewport had no `viewport-fit=cover` and the bar a fixed 20 px bottom padding, so on iPhones the tabs could sit in the home-bar strip, where a tap opens Safari's toolbar instead of the link.
- `a:hover` greyed links on phones too, so a tapped tab stayed grey ("sticky hover").
- No route has a loading state, so a tap on a slow page showed nothing until the server answered.

Also: with six tabs on a 390 px phone, "Form check" wrapped onto two lines and pushed its tab out of line; labels now stay on one line (11 px below 400 px).

Fix: the bar is `fixed` with a spacer in flow (as the header, see [[design-system]]), pads by `env(safe-area-inset-*)`, uses `touch-action: manipulation`, and each tab lights up on tap through `useLinkStatus`. `a:hover` applies only where a real pointer hovers. `wrap` keeps clear of the notch in landscape.

Also on 2026-12-14: the owner saw no bottom tabs in Safari, only the menu icon. The tabs show only to a signed-in athlete, and Safari keeps its own sign-in, separate from Chrome.

Visitors (2026-12-14, owner asked "Add a visitor menu"): signed-out visitors on public pages get their own tab bar, "Browse": Home, Learn, Exercises, Form check, Join. The header menu keeps the other pages; signed-in coaches and admins keep the menu only.

WebKit check (2026-12-14, KRITAGYA PC): `npx playwright install webkit` works here. With an iPhone 14 profile every visitor and athlete tab opens its page after scrolling. Playwright cannot copy the home bar or Safari's moving toolbar, so a real iPhone check is still needed. At 320 px "Form check" ran into "Progress"; tabs under 360 px are now as wide as their label needs, with an e2e check.

False alarm from the same run: `page.goto` hangs in WebKit on Windows on every page with the sign-in video, because `sports.webm` never fires `load` there (a bare page with only that file does the same; the mp4 loads). Sign-up itself works through to `/welcome/4`. Use `waitUntil: 'domcontentloaded'` for such runs.

Hub: [[project-overview]].
