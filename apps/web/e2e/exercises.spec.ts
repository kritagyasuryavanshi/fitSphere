import { expect, test } from '@playwright/test';

// The Reference tier: free-exercise-db entries, searchable and filterable, each with steps, photos and muscles.
test('find an exercise by search and filters, then open it', async ({ page }, testInfo) => {
  // The header holds the link on desktop; a phone reaches it through the menu.
  await page.goto(testInfo.project.name === 'phone' ? '/menu' : '/');
  await page.getByRole('navigation', { name: testInfo.project.name === 'phone' ? 'Menu' : 'Main' }).getByRole('link', { name: 'Exercises' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeVisible();
  await expect(page.getByText('Reference').first()).toBeVisible();

  await page.getByRole('textbox', { name: 'Search', exact: true }).fill('barbell squat');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page).toHaveURL(/q=barbell\+squat/);
  await page.getByLabel('Level').selectOption('beginner');
  await expect(page).toHaveURL(/level=beginner/);
  const tile = page.getByRole('link', { name: /^Quads\s*Barbell Squat\s/ });
  await expect(tile).toBeVisible();

  await tile.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Barbell Squat' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Positions' }).getByRole('img')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'How to do it' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Muscles worked: Quads/ })).toBeVisible();
  await expect(page.getByText('has not checked this entry')).toBeVisible();
});

test('an unknown filter value is ignored and paging works', async ({ page }) => {
  await page.goto('/exercises?muscle=wings');
  await expect(page.getByText(/^\d{3} exercises · page 1 of \d+$/)).toBeVisible();
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByText(/page 2 of/)).toBeVisible();
  await page.goto('/exercises?q=zzzz');
  await expect(page.getByText('No exercises match.')).toBeVisible();
});

test('a muscle part filters the list to exercises that aim at it, best first', async ({ page }) => {
  await page.goto('/exercises?muscle=Upper+chest');
  await expect(page.getByRole('listitem').getByRole('link').first()).toContainText('Upper chestBarbell Incline Bench Press');
});

// The page streams inside Suspense like the lesson page, so an unknown slug shows the not-found page.
test('an unknown exercise shows the not-found page', async ({ page }) => {
  await page.goto('/exercises/no-such-exercise');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found.' })).toBeVisible();
});

test('a reference exercise with a FitSphere lesson links to it', async ({ page }) => {
  await page.goto('/exercises/barbell-squat');
  await page.getByRole('link', { name: /full lesson/i }).click();
  await expect(page).toHaveURL('/learn/gym/back-squat');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
