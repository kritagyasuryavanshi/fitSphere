---
name: decision-new-user-path
type: decision
description: 2026-12-09: FitSphere serves people with no coach too: starter plans, nutrition guides, and an "ask for help" AI; a coach is the next step up
updated: 2026-12-09
---

The owner (2026-12-09): FitSphere is not only for people who want a coach. A beginner who knows nothing about their sport gets basic training first. When they want more, they look for a coach. "Make this much more appealing to new users."

## Owner decisions (2026-12-09)
- **Direction approved:** free FitSphere starter plans per sport that start without an invite, with the step up to a coach at natural moments.
- **"Ask for help" AI, hybrid:** it cites FitSphere lessons when they cover the question. Otherwise it gives general sports guidance, labelled as general guidance. The safety rules stay: no diagnosis, and injury or eating-disorder questions go to a professional. This changes [[decision-ai-grounding]], which allowed library answers only.
- **Nutrition:** reviewed guides per sport and goal, plus protein and water calculators. No meal plans and no calorie targets yet.
- **AI model at launch:** the Gemini free tier with a daily limit per person, because the owner spends nothing for now. Claude can replace it later.

Related: [[decision-movement-cards]] (the same draft, review and publish flow for the new content).

## Spec approved (2026-12-09)
The owner read `docs/plans/new-user-path.md` and agreed ("I have read and I agree"). So M0 is approved: the plan and nutrition outlines in section 8, and every recommendation in section 10:
- **D1:** the Gemini free tier may run in production only with a prompt of question, sport and level; a notice on `/ask`; a privacy notice update; and a global daily cap. This replaces the "local test run only" rule in `apps/web/src/lib/ai/model.ts` once M5 builds those guards.
- **D2:** Boxing plan first, then S&C, then Gym. **D3:** 4 weeks, 3 sessions a week. **D4:** a starter plan may run beside a coach program.
- **D5:** 5 AI questions a day per person. **D6:** general answers block nutrition and drug amounts and allow training counts.
- **D7:** phone tabs Today, Learn, Form check, Ask, Progress. **D8:** Tele-MANAS 14416, which the owner confirms before ship. **D9:** "invite a training partner" waits.
- **Data model:** starter plans use `programs.kind = 'starter'` with no coach, never a house account, so no account can read starter users' logs.
