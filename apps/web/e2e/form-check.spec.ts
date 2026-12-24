import { expect, test } from '@playwright/test';
import { signInAs } from './helpers';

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

test('the setup cues follow the picked movement', async ({ page }) => {
  await page.goto('/form-check?m=squat');
  await expect(page.getByRole('list', { name: 'Setup for squat' })).toContainText('Stand tall before the first rep');
  await page.getByText('Jab', { exact: true }).click();
  await expect(page.getByRole('list', { name: 'Setup for jab' })).toContainText('Start in your guard');
  await expect(page.getByRole('list', { name: 'Setup for squat' })).toHaveCount(0);
});

test('movements waiting for calibration show to admins only', async ({ page, browser }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/form-check');
  await expect(page.getByRole('radio', { name: 'Squat' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Romanian deadlift/ })).toHaveCount(0);

  const admin = await (await browser.newContext()).newPage();
  await signInAs(admin, ['admin']);
  await admin.goto('/form-check?m=romanian-deadlift');
  await expect(admin.getByRole('radio', { name: /Romanian deadlift/ })).toBeChecked();
  await expect(admin.getByText('Not calibrated').first()).toBeVisible();
});

test('admins get a filming guide for every movement waiting for calibration; athletes do not', async ({ page, browser }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/form-check/calibrate');
  await expect(page).toHaveURL('/not-allowed');

  const admin = await (await browser.newContext()).newPage();
  await signInAs(admin, ['admin']);
  await admin.goto('/form-check/calibrate');
  await expect(admin.getByRole('heading', { level: 1, name: 'Calibrate the form check' })).toBeVisible();
  const guide = admin.getByRole('list', { name: 'Movements to calibrate' });
  await expect(guide.getByRole('heading', { level: 2 })).toHaveCount(9);
  await guide.getByRole('link', { name: 'Open the Romanian deadlift check' }).click();
  await expect(admin).toHaveURL(/\/form-check\?m=romanian-deadlift$/);
});

test('live counting swaps the video picker for the camera counter', async ({ page }) => {
  // CI has no camera or pose model, so this checks the page around the counter; the counting rules are unit tested.
  await page.goto('/form-check?m=squat');
  await page.getByText('Count live with the camera').click();
  await expect(page.getByRole('radio', { name: 'Count live with the camera' })).toBeChecked();
  await expect(page.getByRole('heading', { level: 2, name: 'Count live' })).toBeVisible();
  await expect(page.getByText('Choose a video')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start counting' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Say the count out loud' })).toBeChecked();
  await page.getByText('Use a video').click();
  await expect(page.getByText('Choose a video')).toBeVisible();
});

test('recorded checks keep the phone diagnostics opt-in', async ({ page }) => {
  for (const mode of ['', '?trial=3', '?trial=rom']) {
    const testMode=mode==='?trial=3';
    await page.goto('/form-check'+mode);
    await expect(page.locator('#form-video')).toBeEnabled();
    await page.locator('#form-video').setInputFiles({ name:'sample.mp4', mimeType:'video/mp4', buffer:Buffer.from('local UI fixture') });
    await expect(page.getByRole('button',{name:'Check my form',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Run twice'})).toHaveCount(testMode ? 1 : 0);
    await expect(page.getByText(/Range of motion preview/)).toHaveCount(mode==='?trial=rom' ? 1 : 0);
    await expect(page.getByText(/Phone test 3 -/)).toHaveCount(testMode ? 1 : 0);
  }
});
