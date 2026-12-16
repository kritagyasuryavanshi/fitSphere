import { expect, test } from '@playwright/test';
import { admin, coachWithProgram, signInWithEmail } from './helpers';

test('listing a program on the profile keeps unsaved edits in the builder', async ({ page }) => {
  const { coach, programId } = await coachWithProgram(`Listed ${Date.now()}`);
  await signInWithEmail(page, coach.email);
  await page.goto(`/coach/programs/${programId}`);
  await page.getByLabel('Program name').fill('Renamed, not saved yet');
  await page.getByLabel('Summary').fill('Six weeks from stance to combinations.');

  await page.getByRole('button', { name: 'Show on my profile' }).click();
  await expect(page.getByText('Shown on your public profile.')).toBeVisible();
  await expect(page.getByLabel('Program name')).toHaveValue('Renamed, not saved yet');
  await expect(page.getByLabel('Summary')).toHaveValue('Six weeks from stance to combinations.');
});

test('a save from a stale tab is refused, so it cannot overwrite or publish the other tab\'s draft', async ({ page, context }) => {
  const { coach, programId } = await coachWithProgram(`Two tabs ${Date.now()}`);
  await signInWithEmail(page, coach.email);
  const other = await context.newPage();
  await page.goto(`/coach/programs/${programId}`);
  await other.goto(`/coach/programs/${programId}`);

  await other.getByLabel('Program name').fill('Saved in the other tab');
  await other.getByRole('button', { name: 'Save draft' }).click();
  await expect(other).toHaveURL(/saved=\d+/);

  // Refreshing this tab (the profile switch) keeps its edits and its old stamp.
  await page.getByLabel('Program name').fill('Stale tab name');
  await page.getByLabel('Summary').fill('Stale summary');
  await page.getByRole('button', { name: 'Show on my profile' }).click();
  await expect(page.getByText('Shown on your public profile.')).toBeVisible();
  await expect(page.getByLabel('Program name')).toHaveValue('Stale tab name');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('This program changed in another tab or on another device.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Program name')).toHaveValue('Stale tab name');
  await expect(page.getByLabel('Summary')).toHaveValue('Stale summary');
  const { data } = await admin().from('programs').select('title').eq('id', programId).single();
  expect(data!.title).toBe('Saved in the other tab');
});
