import { indiaToday } from '@fitsphere/core';
import { expect, test } from '@playwright/test';
import { admin, fillAboutYou, signUp, userIdByEmail } from './helpers';

// A date of birth `years` before today in India, plus `days`. On 29 February the same day years back
// may not exist, so it steps back to 28 February: a little over `years`, never under.
function birthday(years: number, days = 0) {
  const [y, md] = [Number(indiaToday().slice(0, 4)), indiaToday().slice(4)];
  let date = new Date(`${y - years}${md}T00:00:00Z`);
  if (date.toISOString().slice(4, 10) !== md) date = new Date(`${y - years}-02-28T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function savedProfile(email: string) {
  const id = await userIdByEmail(email);
  const { data: profile } = await admin().from('profiles').select('display_name, date_of_birth').eq('id', id).single();
  const { data: prefs } = await admin().from('athlete_prefs').select('category_id').eq('user_id', id).order('category_id');
  return { ...profile, sports: prefs?.map((p) => p.category_id) };
}

test('step 1 saves the name, date of birth and sports', async ({ page }, testInfo) => {
  const email = `e2e-adult-${testInfo.project.name}-${Date.now()}@test.fitsphere`;
  await signUp(page, email);
  await fillAboutYou(page, 'Kabir', birthday(18), ['Boxing', 'Gym & Fitness']);

  await expect(page).toHaveURL('/welcome/2');
  expect(await savedProfile(email)).toEqual({ display_name: 'Kabir', date_of_birth: birthday(18), sports: ['boxing', 'gym'] });
});

test('the beta is 18+: a day short of 18 sees why, and nothing is saved', async ({ page }, testInfo) => {
  const email = `e2e-minor-${testInfo.project.name}-${Date.now()}@test.fitsphere`;
  await signUp(page, email);
  await fillAboutYou(page, 'Aarav', birthday(18, 1), ['Boxing']);

  await expect(page).toHaveURL('/welcome/under-18');
  await expect(page.getByRole('heading', { level: 1, name: 'FitSphere is 18+ for now' })).toBeVisible();
  await expect(page.getByText('We did not save your date of birth')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Delete my account' })).toHaveAttribute('href', '/account/delete');
  expect(await savedProfile(email)).toEqual({ display_name: '', date_of_birth: null, sports: [] });
  // Signed in but never past step 1, so the app keeps sending them back to it.
  await page.goto('/today', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL('/welcome/1');
});

test('step 1 shows inline errors and keeps what was typed', async ({ page }, testInfo) => {
  await signUp(page, `e2e-errors-${testInfo.project.name}-${Date.now()}@test.fitsphere`);
  await page.getByLabel('First name').fill('Kabir');
  await page.getByLabel('Day').fill('31');
  await page.getByLabel('Month').fill('04');
  await page.getByLabel('Year').fill('1998');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByText('Enter a real date, like 12 06 1998')).toBeVisible();
  await expect(page.getByText('Pick at least one sport')).toBeVisible();
  await expect(page.getByLabel('First name')).toHaveValue('Kabir');
  await expect(page.getByLabel('Day')).toHaveValue('31');
  await expect(page.getByRole('checkbox', { name: /Cricket/ })).toBeDisabled();
});

test('a year in the future is a typo, not a child', async ({ page }, testInfo) => {
  const email = `e2e-typo-${testInfo.project.name}-${Date.now()}@test.fitsphere`;
  await signUp(page, email);
  await fillAboutYou(page, 'Kabir', '2098-06-12', ['Boxing']);
  await expect(page.getByText('Enter a real date, like 12 06 1998')).toBeVisible();
  await expect(page).toHaveURL('/welcome/1');
});

test('step 1 needs a signed-in user', async ({ page }) => {
  await page.goto('/welcome/1', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL('/sign-in');
});
