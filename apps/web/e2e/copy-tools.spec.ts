import { expect, test } from '@playwright/test';
import { coachWithProgram, signInWithEmail } from './helpers';

const sessions = [{ day: 1, title: 'Jab day', items: [{ slug: 'jab', type: 'rounds' as const, prescription: { rounds: 4, work_s: 120, rest_s: 45 }, cue: 'Step in' }] }];

test('a coach copies a program, then copies a week and saves it', async ({ page }) => {
  const title = `Copy me ${Date.now()}`;
  const { coach, programId } = await coachWithProgram(title, { sessions });
  await signInWithEmail(page, coach.email);
  await page.goto(`/coach/programs/${programId}`);
  // The helper seeds the published version only, so give the draft its own session first.
  await page.getByRole('button', { name: 'Add session to week 1' }).click();
  await page.getByLabel('Title for session 1').fill('Jab day');
  await page.getByLabel('Search drills').fill('jab');
  await page.getByRole('button', { name: 'Add The Jab' }).click();
  await page.getByLabel('Rounds', { exact: true }).fill('4');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Draft saved')).toBeVisible();

  await page.goto('/coach/programs');
  await page.getByRole('button', { name: new RegExp(`^Duplicate.*${title}`) }).click();
  await expect(page).not.toHaveURL(new RegExp(programId));
  await expect(page).toHaveURL(/\/coach\/programs\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel('Program name')).toHaveValue(`${title} (copy)`);
  const drills = page.getByRole('list', { name: 'Drills in Day 1 · Jab day' });
  await expect(drills).toContainText('4 × 2 min');

  // Week 1 to every later week, all of them empty: no question asked.
  await page.getByRole('button', { name: 'Duplicate week', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Week 1 copied to week 2, 3, 4, 5, 6.');
  await page.getByRole('button', { name: 'Week 6', exact: true }).click();
  await expect(drills).toContainText('4 × 2 min');

  // Week 6 changes; week 1 does not. Then week 6 over week 2 asks first, and No changes nothing.
  await page.getByLabel('Title for session 1').fill('Power day');
  await page.getByLabel('Duplicate week 6 to').selectOption('2');
  page.once('dialog', (d) => void d.dismiss());
  await page.getByRole('button', { name: 'Duplicate week', exact: true }).click();
  await page.getByRole('button', { name: 'Week 2', exact: true }).click();
  await expect(page.getByLabel('Title for session 1')).toHaveValue('Jab day');
  await page.getByRole('button', { name: 'Week 6', exact: true }).click();
  await page.getByLabel('Duplicate week 6 to').selectOption('2');
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Duplicate week', exact: true }).click();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Draft saved')).toBeVisible();
  await page.getByRole('button', { name: 'Week 2', exact: true }).click();
  await expect(page.getByLabel('Title for session 1')).toHaveValue('Power day');
  await page.getByRole('button', { name: 'Week 1', exact: true }).click();
  await expect(page.getByLabel('Title for session 1')).toHaveValue('Jab day');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
