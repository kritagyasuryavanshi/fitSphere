import { expect, test } from '@playwright/test';

test.describe('search', () => {
  test('jab finds the jab lesson first, its drills, and filters by type', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Search lessons and drills' }).first().click();
    // The home page has its own search box, so wait for the search page before typing.
    await expect(page).toHaveURL(/\/search/);
    await page.getByRole('searchbox', { name: /Search lessons/ }).fill('jab');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/\/search\?q=jab/);

    const results = page.getByRole('list', { name: 'Results' }).getByRole('link');
    await expect(results.first()).toContainText('The Jab');
    await expect(results.first()).toContainText('Skill lesson');

    await page.getByRole('link', { name: /^Drills \d+/ }).click();
    await expect(page).toHaveURL(/type=drill/);
    await expect(results.filter({ visible: true }).first()).toContainText('Drill');
    await expect(results.filter({ visible: true }).filter({ hasText: 'Skill lesson' })).toHaveCount(0);
  });

  test('the home page search also finds the exercise list', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox', { name: 'Search lessons and exercises' }).fill('barbell squat');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=barbell\+squat/);
    await expect(page.getByRole('region', { name: 'In the exercise list' }).getByRole('link', { name: /Barbell Squat/ }).first()).toHaveAttribute('href', /^\/exercises\//);
    // The counts include that list, and Drills leaves it out.
    await expect(page.getByRole('link', { name: /^All [1-9]/ })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText(/^[1-9]\d* results? for/);
    await page.getByRole('link', { name: /^Drills \d+/ }).click();
    await expect(page).toHaveURL(/type=drill/);
    await expect(page.getByRole('region', { name: 'In the exercise list' }).filter({ visible: true })).toHaveCount(0);
  });

  test('everyday searches work: a body part with "workout", "muscles", and a typo', async ({ page }) => {
    const list = page.getByRole('region', { name: 'In the exercise list' });
    await page.goto('/search?q=chest+workout');
    await expect(list.getByRole('link').first()).toBeVisible();
    await page.goto('/search?q=muscles');
    await expect(page.getByRole('region', { name: 'Exercises by muscle' }).getByRole('link', { name: 'Chest', exact: true })).toHaveAttribute('href', '/exercises?muscle=chest');
    await page.goto('/search?q=dumbell');
    await expect(page.getByRole('status')).toHaveText(/^[1-9]\d* results for “dumbbell”/);
    await expect(page.getByText('Nothing matched “dumbell”')).toBeVisible();
  });

  test('no match says so', async ({ page }) => {
    await page.goto('/search?q=zzzqqq');
    await expect(page.getByRole('status')).toHaveText('0 results for “zzzqqq”');
  });
});
