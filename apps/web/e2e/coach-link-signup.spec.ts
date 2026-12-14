import { expect, test } from '@playwright/test';
import { choose, coachWithProgram, createUser, fillAboutYou, signInWithEmail, signUp } from './helpers';

// The database decides whether the link opens the invite gate (coach_link_signup_test.sql); this is the way through.
test('a new person signs up from a coach link and comes back to join', async ({ page }, testInfo) => {
  const title = `Link plan ${Date.now()}`;
  const { joinPath } = await coachWithProgram(title);
  await page.goto(joinPath);
  await page.getByRole('button', { name: 'Sign in or join free' }).click();
  await expect(page).toHaveURL('/sign-in');

  await signUp(page, `e2e-link-${testInfo.project.name}-${Date.now()}@test.fitsphere`);
  await fillAboutYou(page, 'Neha', '1998-06-12', ['Boxing']);
  await expect(page).toHaveURL('/welcome/2');
  await page.getByRole('radio', { name: /A few classes/ }).check();
  await page.getByRole('checkbox', { name: 'Learn proper technique' }).check();
  await choose(page, '4');
  await choose(page, 'No');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page).toHaveURL('/welcome/4');
  await page.getByRole('link', { name: /Join your coach’s program/ }).click();
  await expect(page).toHaveURL(joinPath);
  await page.getByRole('button', { name: 'Join program' }).click();
  await expect(page.getByRole('status')).toContainText(`You are in ${title}.`);
  // Joined, so the next visit to the summary offers no invite.
  await page.goto('/welcome/4');
  await expect(page.getByRole('link', { name: /I have a coach’s invite link/ })).toBeVisible();
});

test('someone with an account signs in from a coach link and lands back on it', async ({ page }) => {
  const { joinPath } = await coachWithProgram(`Link plan ${Date.now()}`);
  const athlete = await createUser(['athlete']);
  await page.goto(joinPath);
  await page.getByRole('button', { name: 'Sign in or join free' }).click();
  await expect(page).toHaveURL('/sign-in');
  await signInWithEmail(page, athlete.email);
  await expect(page).toHaveURL(joinPath);
  await page.getByRole('button', { name: 'Join program' }).click();
  await expect(page.getByRole('status')).toContainText('You are in');
  // The invite is used up: the next sign-in goes to Today.
  await signInWithEmail(page, athlete.email);
  await expect(page).toHaveURL('/today');
});
