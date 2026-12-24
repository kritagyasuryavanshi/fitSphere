import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { admin, coachWithProgram, createUser, fillAboutYou, choose, signInWithEmail, signUpFromHere } from './helpers';

const choosePlan = async (page: Page) => {
  await page.goto('/start/boxing-foundations');
  await page.getByRole('button', { name: 'Sign in to start free' }).click();
  await expect(page).toHaveURL('/sign-in');
};
const keptPlan = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === 'start_plan')?.value;

// New-user path M3 (docs/plans/new-user-path.md): a beginner with no coach starts a free FitSphere plan.
test('a visitor previews Boxing Foundations before signing in', async ({ page }) => {
  await page.goto('/start');
  await page.getByRole('link', { name: /Boxing Foundations/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Boxing Foundations' })).toBeVisible();
  for (const w of [1, 2, 3, 4, 5, 6]) await expect(page.getByRole('heading', { name: `Week ${w}` })).toBeVisible();
  await expect(page.getByText('Your first stance', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in to start free' })).toBeVisible();
});

test('a plan chosen as a guest is there after sign-in, and does not start by itself', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  await page.goto('/start/boxing-foundations');
  await page.getByRole('button', { name: 'Sign in to start free' }).click();
  await expect(page).toHaveURL('/sign-in');
  await signInWithEmail(page, email);
  await expect(page).toHaveURL('/start/boxing-foundations');
  const enrolled = async () => (await admin().from('enrollments').select('id').eq('athlete_id', id)).data?.length;
  expect(await enrolled()).toBe(0);
  await page.getByRole('button', { name: 'Start free' }).click();
  await expect(page).toHaveURL('/today');
  expect(await enrolled()).toBe(1);
});

test('a guest can sign in without the plan they chose', async ({ page, context }) => {
  const { email } = await createUser(['athlete']);
  await choosePlan(page);
  await page.getByRole('button', { name: 'Sign in without the plan' }).click();
  await expect(page.getByText('we open the free plan you chose')).toHaveCount(0);
  expect(await keptPlan(context)).toBeUndefined();
  await signInWithEmail(page, email);
  await expect(page).toHaveURL('/today');
});

test('the chosen plan opens at one sign-in only', async ({ page, context }) => {
  const { email } = await createUser(['athlete']);
  await choosePlan(page);
  await signInWithEmail(page, email);
  await expect(page).toHaveURL('/start/boxing-foundations');
  expect(await keptPlan(context)).toBeUndefined();
});

test('logging out in the middle of sign-up drops the plan', async ({ page, context }) => {
  const { email } = await createUser(['athlete'], { stepsDone: 1 });
  await choosePlan(page);
  await signInWithEmail(page, email);
  await expect(page).toHaveURL('/welcome/2');
  expect(await keptPlan(context)).toBe('boxing-foundations');
  await page.goto('/account');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/');
  expect(await keptPlan(context)).toBeUndefined();
});

test('the plan lasts through sign-up, and "Start on my own" drops it', async ({ page, context }, testInfo) => {
  await choosePlan(page);
  await signUpFromHere(page, `e2e-plan-${testInfo.project.name}-${Date.now()}@test.fitsphere`);
  await fillAboutYou(page, 'Kabir', '1998-06-12', ['Boxing']);
  await expect(page).toHaveURL('/welcome/2');
  await page.getByRole('radio', { name: /Brand new/ }).check();
  await choose(page, '3');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL('/welcome/4');
  await expect(page.getByRole('region', { name: 'The plan you chose' })).toContainText('Boxing Foundations');
  await page.getByRole('button', { name: /Start on my own/ }).click();
  await expect(page).toHaveURL('/today');
  expect(await keptPlan(context)).toBeUndefined();
});

test('an invite chosen after a plan replaces it, and joins nothing by itself', async ({ page, context }) => {
  const { joinPath } = await coachWithProgram('Invite over plan');
  const { id, email } = await createUser(['athlete']);
  await choosePlan(page);
  await page.goto(joinPath);
  await page.getByRole('button', { name: /Sign in/ }).click();
  await expect(page).toHaveURL('/sign-in');
  expect(await keptPlan(context)).toBeUndefined();
  await signInWithEmail(page, email);
  await expect(page).toHaveURL(joinPath);
  expect((await admin().from('enrollments').select('id').eq('athlete_id', id)).data).toEqual([]);
});

test('two days a week with no equipment gets an honest no, not a gym plan', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: id, category_id: 'gym', answers: { goal: 'muscle', place: 'bodyweight', lifting: 'new' } })).error).toBeNull();
  expect((await admin().from('athlete_basics').update({ days_per_week: 2 }).eq('user_id', id)).error).toBeNull();
  await signInWithEmail(page, email);
  await page.goto('/today');
  const none = page.getByRole('region', { name: 'No free plan fits yet' });
  await expect(none).toContainText('It needs 3 days a week, and you have 2.');
  await expect(page.getByRole('button', { name: 'Start your first session' })).toHaveCount(0);
});

test('a new boxer starts the plan from Today and logs a drill that only they see', async ({ page }) => {
  const { id, email } = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: id, category_id: 'boxing' })).error).toBeNull();
  expect((await admin().from('athlete_basics').update({ days_per_week: 3 }).eq('user_id', id)).error).toBeNull();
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

test('a home-gym lifter is offered Build Your Base: Home, and an experienced lifter is told it is a beginner plan', async ({ page, browser }) => {
  const home = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: home.id, category_id: 'gym', answers: { place: 'home', lifting: 'new' } })).error).toBeNull();
  await signInWithEmail(page, home.email);
  await page.goto('/today');
  await expect(page.getByRole('region', { name: 'Build Your Base: Home' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'see which coaches are live' })).toHaveCount(0);

  const pro = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert({ user_id: pro.id, category_id: 'gym', answers: { place: 'full_gym', lifting: '3_plus' } })).error).toBeNull();
  const other = await browser.newPage();
  await signInWithEmail(other, pro.email);
  await other.goto('/today');
  const offer = other.getByRole('region', { name: 'Gym Foundations' });
  await expect(offer.getByRole('link', { name: 'see which coaches are live' })).toHaveAttribute('href', '/coaches');
  // createUser saves 4 days a week, and there is no 4-day plan.
  await expect(offer).toContainText('no reviewed 4-day plan, such as upper/lower, yet');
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
