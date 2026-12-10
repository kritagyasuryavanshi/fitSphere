---
name: lesson-next-hidden-route
type: lesson
description: 2026-12-10: Next keeps a route you leave in the DOM, hidden, so body:has() rules still match it
updated: 2026-12-10
---

In [[session-28]], #136 padded the body with `body:has(header.nav)` rules for the fixed header. After a client-side move from the home page, Next kept the home route in the DOM with an inline `display: none !important`. The rule for its hero still matched, so the next page's heading sat under the header. Fixed in #137. Hub: [[design-system]].

- Never key layout off `body:has(...)`. Put the spacing next to the element: the header brings an in-flow spacer of its own height, and a hero pulls up under it with `-mt-[65px]`.
- `e2e/shells.spec.ts` has the regression test: move from `/` to `/exercises` and expect the h1 below 64px.
- Related: an `sr-only` label inside a scrolling list without `position: relative` is placed against the page and can stretch it. The program builder's drill library added about 2,100px this way (fixed in #139).
