import { expect, test } from '@playwright/test';
import { coachWithProgram, signInWithEmail } from './helpers';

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
