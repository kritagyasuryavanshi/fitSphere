---
name: decision-ask-ai-hidden
type: decision
description: 2026-12-18: the owner hid Ask AI everywhere behind ASK_AI_VISIBLE=false; it never worked in production on the free Gemini quota
updated: 2026-12-18
---

# Ask AI hidden

- **Why:** all 3 production questions failed. The free `gemini-3.8-flash` quota is 20 requests a day per project, and evals used it up. Slow retries hid the 429s (Codex found it from the 62/63/127 s timings). The owner chose "remove it for now" over a paid key.
- **How:** one switch, `ASK_AI_VISIBLE = false` in `apps/web/src/lib/athlete-links.ts` (#172). It hides the menu link, `/ask` (404), lesson chips, Today's "Added from Ask AI", the sign-up and account AI consent (saved as no), and AI copy in terms and privacy. The server actions refuse. The code stays.
- **Bring it back:** set the switch to `true`, restore the skipped e2e tests from git (`ask-ai.spec`, appeal, account and welcome-steps), and use a paid Gemini or Claude key. #171 (Lite model, 2 tries at 20 s, logged failure status) is the starting point. Run the eval only on a separate Google project, because the quota is per project.
- Users who re-save sign-up steps 2 or 3 while hidden lose any earlier AI consent, and must opt in again.
- Builds on [[ai-assistant]].
