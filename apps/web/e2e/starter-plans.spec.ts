import { expect, test } from '@playwright/test';
import { admin, createUser, signInWithEmail } from './helpers';

// New-user path M3 (docs/plans/new-user-path.md): a beginner with no coach starts a free FitSphere plan.
test('a visitor previews Boxing Foundations before signing in', async ({ page }) => {
  await page.goto('/start');
  await page.getByRole('link', { name: /Boxing Foundations/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Boxing Foundations' })).toBeVisible();
  for (const w of [1, 2, 3, 4, 5, 6]) await expect(page.getByRole('heading', { name: `Week ${w}` })).toBeVisible();
  await expect(page.getByText('Your first stance', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in to start free' })).toBeVisible();
});

test('a new boxer starts the plan from Today and logs a drill that only they see', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: id, category_id: 'boxing' })).error).toBeNull();
  await signInWithEmail(page, email);

  await page.goto('/today');
  const offer = page.getByRole('region', { name: 'Boxing Foundations' });
  await expect(offer.getByText('Free plan for you')).toBeVisible();
  await offer.getByRole('button', { name: 'Start your first session' }).click();

  // Week 1, day 1 is today, and no coach is named.
  const session = page.getByRole('article', { name: 'Your first stance' });
  await expect(session).toBeVisible();
  await expect(session).toContainText('Boxing Foundations, week 1 · FitSphere plan');
  await page.getByRole('link', { name: 'Start session: Your first stance' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Boxing warm-up' })).toBeVisible();
  const log = page.getByRole('region', { name: 'Log it' });
  await expect(log.getByText('Only you see this')).toBeVisible();
  await log.getByLabel('Technique 4 of 5').check({ force: true });
  await log.getByLabel('Effort 5 of 10').check({ force: true });
  await log.getByLabel('Note for yourself').fill('Felt loose by the end.');
  await log.getByRole('button', { name: 'Save and next drill' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Skipping rope' })).toBeVisible();
});

// New-user path M7: S&C Athletic Base and Gym Foundations, and the suggestion rules of section 6.
test('the start page lists the free plans', async ({ page }) => {
  await page.goto('/start');
  for (const slug of ['boxing-foundations', 'sc-build-your-base', 'sc-build-your-base-home', 'gym-foundations-v2']) await expect(page.locator(`a[href="/start/${slug}"]`)).toBeVisible();
  for (const old of ['sc-athletic-base', 'gym-foundations', 'boxing-basics']) await expect(page.locator(`a[href="/start/${old}"]`)).toHaveCount(0);
  await page.locator('a[href="/start/gym-foundations-v2"]').click();
  await expect(page.getByText('Squat, press and row').first()).toBeVisible();
});

test('a home-gym lifter is offered Build Your Base: Home, and an experienced lifter sees "Find a coach" first', async ({ page, browser }) => {
  const home = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: home.id, category_id: 'gym', answers: { place: 'home', lifting: 'new' } })).error).toBeNull();
  await signInWithEmail(page, home.email);
  await page.goto('/today');
  await expect(page.getByRole('region', { name: 'Build Your Base: Home' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find a coach' })).toHaveCount(0);

  const pro = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: pro.id, category_id: 'gym', answers: { place: 'full_gym', lifting: '3_plus' } })).error).toBeNull();
  const other = await browser.newPage();
  await signInWithEmail(other, pro.email);
  await other.goto('/today');
  const offer = other.getByRole('region', { name: 'Gym Foundations' });
  await expect(offer.getByRole('link', { name: 'Find a coach' })).toHaveAttribute('href', '/coaches');
  await other.close();
});

// Starter plans, second version (docs/memory/decision-starter-plans-v2.md): S&C with a gym gets the barbell plan.
test('an S&C athlete with gym access starts Build Your Base on a squat day', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: id, category_id: 'sc' })).error).toBeNull();
  expect((await admin().from('athlete_basics').update({ equipment: ['gym'] }).eq('user_id', id)).error).toBeNull();
  await signInWithEmail(page, email);
  await page.goto('/today');
  const offer = page.getByRole('region', { name: 'Build Your Base' });
  await offer.getByRole('button', { name: 'Start your first session' }).click();
  await expect(page.getByRole('article', { name: 'Squat and push' })).toContainText('Build Your Base, week 1 · FitSphere plan');
});
