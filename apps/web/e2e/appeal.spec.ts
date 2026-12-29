import { expect, test } from '@playwright/test';
import { admin, createUser, signInWithEmail } from './helpers';

// New-user path M6 (docs/plans/new-user-path.md, section 7): the weekly goal ring, reminders, the session summary and
// the "Ask about this lesson" chips.
test('a new boxer opts into reminders, finishes day 1, and sees what they learned and the weekly ring move', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: id, category_id: 'boxing' })).error).toBeNull();
  await signInWithEmail(page, email);

  await page.goto('/today');
  const offer = page.getByRole('region', { name: 'Boxing Foundations' });
  await offer.getByLabel('Email me a reminder before my sessions').check();
  await offer.getByRole('button', { name: 'Start your first session' }).click();
  // The goal is the plan's session days left this week, up to 3, so it depends on the weekday the test runs.
  await expect(page.getByText(/^0 of [1-3] training days? this week$/)).toBeVisible();

  // Log all 7 drills of week 1, day 1.
  await page.getByRole('link', { name: 'Start session: Your first stance' }).click();
  const log = page.getByRole('region', { name: 'Log it' });
  for (let i = 0; i < 7; i++) {
    // Seven drills: bring the log form into view each time before checking (phone CI once found it off screen).
    await log.scrollIntoViewIfNeeded();
    await log.getByLabel('Technique 4 of 5').check({ force: true });
    await log.getByLabel('Effort 5 of 10').check({ force: true });
    await log.getByRole('button', { name: /Save and (next drill|see summary)/ }).click();
    if (i < 6) await expect(page.getByText(`Drill ${i + 2} of 7`)).toBeVisible();
  }
  await page.getByRole('button', { name: 'Finish session' }).click();
  await expect(page.getByRole('heading', { name: 'Session done.' })).toBeVisible();
  const learned = page.getByRole('region', { name: 'What you learned' });
  await expect(learned).toContainText('Stance:');
  await expect(learned).toContainText('Boxing warm-up:');
  await expect(page.getByText(/^Next session: \w+day/)).toBeVisible();

  await page.goto('/today');
  await expect(page.getByText(/^1 of [1-3] training days? this week/)).toBeVisible();
  await page.goto('/account/notifications');
  await expect(page.getByLabel('A reminder on days I have a session')).toBeChecked();
});

// Ask AI is hidden for now (ASK_AI_VISIBLE in lib/athlete-links.ts). Bring the old test back from git when it returns.
test('while Ask AI is hidden, a lesson offers no AI questions, the menu has no Ask AI and /ask is not found', async ({ page }) => {
  const { email } = await createUser(['athlete']);
  await signInWithEmail(page, email);
  await page.goto('/learn/boxing/jab');
  await expect(page.getByRole('heading', { name: 'Safety', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ask about this lesson' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ask AI' })).toHaveCount(0);
  const res = await page.goto('/ask');
  expect(res?.status()).toBe(404);
});

test('the plan preview tells a visitor how to get an invite, and the landing page hooks the form check', async ({ page }) => {
  await page.goto('/start/boxing-foundations');
  await expect(page.getByText(/No invite yet\? Ask the friend or coach/)).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Check your form/ })).toHaveAttribute('href', '/form-check');
});
