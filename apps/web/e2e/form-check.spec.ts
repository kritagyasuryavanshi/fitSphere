import { expect, test } from '@playwright/test';

// The AI form check runs MediaPipe in the browser; its rules are unit tested in lib/form-check.test.ts.
// CI does not download the 6 MB model, so this checks the page and the links into it.
test('an exercise page links to the form check for its movement', async ({ page }) => {
  await page.goto('/exercises/goblet-squat');
  await page.getByRole('link', { name: /check your squat/ }).click();
  await expect(page).toHaveURL(/\/form-check\?m=squat$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Form check' })).toBeVisible();
  await expect(page.getByText('AI check, not a coach')).toBeVisible();
  await expect(page.getByText('Nothing is uploaded or saved')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Squat' })).toBeChecked();
  await expect(page.getByText('Side on to the camera')).toBeVisible();
  await expect(page.getByText('Choose a video')).toBeVisible();
});

test('the header opens the form check; the jab is picked, and the check waits for a video', async ({ page }, testInfo) => {
  // The header holds the link on desktop; a phone reaches it through the menu.
  await page.goto(testInfo.project.name === 'phone' ? '/menu' : '/');
  await page.getByRole('navigation', { name: testInfo.project.name === 'phone' ? 'Menu' : 'Main' }).getByRole('link', { name: 'Form check' }).click();
  await page.getByText('Jab', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Jab' })).toBeChecked();
  await expect(page.getByRole('button', { name: /Check my form/ })).toHaveCount(0);
});
