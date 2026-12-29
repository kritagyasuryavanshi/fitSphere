import { expect, test } from '@playwright/test';
import { admin, coachWithProgram, newPage, signInAs, signInWithEmail } from './helpers';

const shot = async (page: import('@playwright/test').Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png`, fullPage: true });
};

test('a coach plans a percent of the best lift, and the athlete gets it in kg', async ({ page, browser }, testInfo) => {
  const title = `Strength block ${Date.now()}`;
  const { coach, programId, joinPath } = await coachWithProgram(title, { category: 'gym', published: false });
  await signInWithEmail(page, coach.email);
  await page.goto(`/coach/programs/${programId}`);
  await page.getByRole('button', { name: 'Add session to week 1' }).click();
  await page.getByLabel('Title for session 1').fill('Squat day');
  await page.getByLabel('Search drills').fill('back squat');
  await page.getByRole('button', { name: 'Add Back squat', exact: true }).click();
  await page.getByLabel('Sets', { exact: true }).fill('2');
  await page.getByLabel('Reps', { exact: true }).fill('3');
  // Kg and percent replace each other.
  await page.getByLabel('Load (kg, optional)').fill('100');
  await page.getByLabel('Or % of best lift').fill('85');
  await expect(page.getByLabel('Load (kg, optional)')).toHaveValue('');
  await expect(page.getByRole('list', { name: 'Drills in Day 1 · Squat day' })).toContainText('2 × 3 · 85% of best lift');
  await shot(page, `builder-${testInfo.project.name}`);
  await page.getByRole('button', { name: 'Publish changes' }).click();
  await expect(page.getByText('Published version 1.')).toBeVisible();

  const athlete = await newPage(browser);
  await signInAs(athlete, ['athlete'], { name: 'Neha' });
  await athlete.goto(joinPath);
  await athlete.getByRole('button', { name: 'Join program' }).click();
  await expect(athlete.getByText(/You are in/)).toBeVisible();
  await athlete.goto('/today');
  await athlete.getByRole('link', { name: 'Start session: Squat day' }).click();

  await athlete.getByRole('button', { name: 'Full log' }).click();
  const sets = athlete.getByRole('region', { name: 'Back squat' });
  await expect(sets).toContainText('Plan: 2 × 3 at 85% of best lift.');
  // No best lift yet: the load stays empty, and an empty load is not saved as bodyweight.
  await expect(sets.getByLabel('Set 1 weight in kg')).toHaveValue('');
  await sets.getByRole('button', { name: 'Log set 1' }).click();
  await expect(sets.getByRole('alert')).toHaveText('Enter the load you used, in kg.');
  await shot(athlete, `player-empty-${testInfo.project.name}`);
  await sets.getByLabel('Best lift for one rep (kg)').fill('140');
  await sets.getByRole('button', { name: 'Save best lift' }).click();
  await expect(sets).toContainText('85% of best lift, 117.5 kg');
  await expect(sets.getByLabel('Set 1 weight in kg')).toHaveValue('117.5');
  await sets.getByLabel(/^Set 1 effort/).selectOption('8');
  await sets.getByRole('button', { name: 'Log set 1' }).click();
  await expect(sets.getByRole('button', { name: /^Set 1 logged, 3 reps, 117.5 kg/ })).toBeVisible();

  // A heavier lift today raises the best lift, but today's plan stays.
  await sets.getByLabel('Set 2 weight in kg').fill('145');
  await sets.getByLabel('Set 2 reps').fill('1');
  await sets.getByRole('button', { name: 'Log set 2' }).click();
  await expect(sets.getByRole('button', { name: /^Set 2 logged, 1 reps?, 145 kg/ })).toBeVisible();
  await expect(sets).toContainText('85% of best lift, 117.5 kg');
  await shot(athlete, `player-${testInfo.project.name}`);
  // The saved sets survive a new best lift.
  await sets.getByRole('button', { name: 'Change best lift' }).click();
  await sets.getByLabel('Best lift for one rep (kg)').fill('150');
  await sets.getByRole('button', { name: 'Save best lift' }).click();
  await expect(sets).toContainText('85% of best lift, 127.5 kg');
  await expect(sets.getByRole('button', { name: /^Set 2 logged, 1 reps?, 145 kg/ })).toBeVisible();

  await athlete.goto('/progress/gym');
  await expect(athlete.getByRole('region', { name: 'Best lifts, one rep' })).toContainText(/Back squat\s*150 kg/);
  await shot(athlete, `progress-${testInfo.project.name}`);
  expect(await athlete.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  const { data: e } = await admin().from('enrollments').select('id').eq('program_id', programId).single();
  await page.goto(`/coach/athletes/${e!.id}`);
  await expect(page.getByRole('region', { name: 'Best lifts, one rep' })).toContainText(/Back squat\s*150 kg/);
  await shot(page, `coach-${testInfo.project.name}`);
});
