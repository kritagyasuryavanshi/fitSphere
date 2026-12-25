import { expect, test, type Page } from '@playwright/test';

// The first thing on /nutrition: type a meal, check it, save it. Planning is behind More tools.
const today = (page: Page) => page.getByRole('region', { name: 'Today', exact: true });
const review = (page: Page) => page.getByRole('region', { name: 'Check your meal' });

async function read(page: Page, meal: string) {
  await page.getByLabel('What did you eat?').fill(meal);
  await page.getByRole('button', { name: 'Review meal' }).click();
  await expect(page.getByRole('heading', { name: 'Check your meal' })).toBeFocused();
}
const save = (page: Page) => review(page).getByRole('button', { name: 'Save meal' }).click();

test('the example is read, checked, saved and counted', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition');
  await read(page, '2 roti, dal, 100g paneer');
  await expect(review(page).getByLabel('Grams of Plain commercial roti')).toHaveValue('80');
  await expect(review(page).getByLabel('Grams of Boiled lentils')).toHaveValue('120');
  await expect(review(page).getByText(/You gave no amount, so this is one portion/)).toBeVisible();
  await expect(review(page).getByLabel('Grams of paneer')).toHaveValue('100');
  await expect(review(page).getByText(/We have no food values for this/)).toBeVisible();
  // Roti 9 g and lentils 10.8 g.
  await expect(review(page).getByText(/^About 20 g protein/)).toBeVisible();
  await expect(review(page).getByText(/Not counted: protein for 1 food/)).toBeVisible();
  await expect(today(page).getByText('No meals yet today.')).toBeVisible();

  await review(page).getByText('Add values from the pack (optional)').click();
  await review(page).getByLabel('Protein in 100 g').fill('20');
  await expect(review(page).getByText(/^About 40 g protein/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await save(page);
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeFocused();
  await expect(today(page).getByRole('definition').first()).toHaveText('40 g');
  await expect(today(page).getByText(/paneer 100 g/)).toBeVisible();
  await expect(page.getByLabel('What did you eat?')).toHaveValue('');
});

test('an amount that is missing or wrong stops the save, and a correction lets it through', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '2 samosa, no onion');
  await expect(review(page).getByText(/Left out: “no onion”/)).toBeVisible();
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Fix the marked foods first.');
  await review(page).getByLabel('Grams of samosa').fill('2000');
  await expect(review(page).getByText('Enter 1 to 1000 g.')).toBeVisible();
  await review(page).getByLabel('Grams of samosa').fill('120');
  await save(page);
  await expect(today(page).getByText(/samosa 120 g/)).toBeVisible();
  await expect(today(page).getByText('Protein and calories not known')).toBeVisible();
});

test('an unknown food can be matched to one in the list, and Back keeps the text', async ({ page }) => {
  await page.goto('/nutrition');
  await page.getByRole('button', { name: 'Review meal' }).click();
  await expect(page.getByText(/^We found no food/)).toBeVisible();
  await read(page, '100g paneer');
  await review(page).getByLabel(/^Food for/).selectOption('tofu');
  await expect(review(page).getByLabel('Grams of Firm tofu')).toHaveValue('100');
  await review(page).getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('What did you eat?')).toBeFocused();
  await expect(page.getByLabel('What did you eat?')).toHaveValue('100g paneer');
});

test('budget, time and diet never stop a log', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByLabel('This meal (₹)').fill('1');
  await page.getByLabel('I eat', { exact: true }).selectOption('vegan');
  await page.getByLabel('I can cook').uncheck();
  await read(page, '500 g chicken');
  await expect(review(page).getByText(/Allergy check/)).toHaveCount(0);
  await save(page);
  await expect(today(page).getByText(/Roasted chicken breast 500 g/)).toBeVisible();
});

test('a food to leave out needs a clear yes, also in a repeat', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await read(page, '100 g dahi');
  await save(page);
  await page.getByText('Leave out foods', { exact: true }).click();
  await page.getByLabel('Milk', { exact: true }).check();
  await page.getByRole('button', { name: 'Repeat: Plain whole curd 100 g' }).click();
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Confirm the allergy check first.');
  const meals = today(page).getByRole('list', { name: 'Meals today' }).getByRole('listitem');
  await expect(meals).toHaveCount(1);
  await review(page).getByLabel('I checked. Log it anyway.').check();
  await save(page);
  await expect(meals).toHaveCount(2);

  // We do not know what is in an unknown food, so it asks too.
  await read(page, '100g paneer');
  await expect(review(page).getByText(/Allergy check: paneer/)).toBeVisible();
});

test('water is one press, and history is kept only after a choice', async ({ page }) => {
  await page.goto('/nutrition');
  await today(page).getByRole('button', { name: 'Add 250 ml of water' }).click();
  await expect(today(page).getByText('250 ml', { exact: true })).toBeVisible();
  await read(page, '100 g dahi');
  await review(page).getByLabel('Day', { exact: true }).selectOption({ index: 1 });
  await save(page);
  await expect(page.getByText('History (1 day)')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('fitsphere.journal.')))).toEqual([]);

  await today(page).getByRole('button', { name: 'Keep my meals in this browser' }).click();
  await expect(today(page).getByText(/^Kept in this browser only/)).toBeVisible();
  await page.reload();
  await expect(today(page).getByText('250 ml', { exact: true })).toBeVisible();
  await page.getByText('History (1 day)').click();
  await expect(page.getByRole('button', { name: /^Remove .*Plain whole curd/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Repeat: Plain whole curd 100 g' })).toBeVisible();
});

test('what the person types is not sent', async ({ page }) => {
  await page.goto('/nutrition');
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
  await read(page, '100g paneer');
  await save(page);
  await expect(today(page).getByText(/paneer 100 g/)).toBeVisible();
  expect(sent.filter((r) => /paneer/i.test(r))).toEqual([]);
});
