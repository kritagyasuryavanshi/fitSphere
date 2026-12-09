import { expect, test } from '@playwright/test';
import { admin, createUser, signInWithEmail } from './helpers';

// New-user path M3 (docs/plans/new-user-path.md): a beginner with no coach starts a free FitSphere plan.
test('a visitor previews Boxing Basics before signing in', async ({ page }) => {
  await page.goto('/start');
  await page.getByRole('link', { name: /Boxing Basics/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Boxing Basics' })).toBeVisible();
  for (const w of [1, 2, 3, 4]) await expect(page.getByRole('heading', { name: `Week ${w}` })).toBeVisible();
  await expect(page.getByText('Stance and guard')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in to start free' })).toBeVisible();
});

test('a new boxer starts the plan from Today and logs a drill that only they see', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: id, category_id: 'boxing' })).error).toBeNull();
  await signInWithEmail(page, email);

  await page.goto('/today');
  const offer = page.getByRole('region', { name: 'Boxing Basics' });
  await expect(offer.getByText('Free plan for you')).toBeVisible();
  await offer.getByRole('button', { name: 'Start your first session' }).click();

  // Week 1, day 1 is today, and no coach is named.
  const session = page.getByRole('article', { name: 'Stance and guard' });
  await expect(session).toBeVisible();
  await expect(session).toContainText('Boxing Basics, week 1 · FitSphere plan');
  await page.getByRole('link', { name: 'Start session: Stance and guard' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Boxing warm-up' })).toBeVisible();
  const log = page.getByRole('region', { name: 'Log it' });
  await expect(log.getByText('Only you see this')).toBeVisible();
  await log.getByLabel('Technique 4 of 5').check({ force: true });
  await log.getByLabel('Effort 5 of 10').check({ force: true });
  await log.getByLabel('Note for yourself').fill('Felt loose by the end.');
  await log.getByRole('button', { name: 'Save and next drill' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Stance' })).toBeVisible();
});
