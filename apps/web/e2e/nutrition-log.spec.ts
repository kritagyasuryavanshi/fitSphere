import { expect, test, type Page } from '@playwright/test';

// The first thing on /nutrition: type a meal, check it, save it. Planning is behind More tools.
const today = (page: Page) => page.getByRole('region', { name: 'Today', exact: true });
const review = (page: Page) => page.getByRole('region', { name: 'Check your meal' });

async function read(page: Page, meal: string) {
  await page.getByLabel('What did you eat?').fill(meal);
  await page.getByRole('button', { name: 'Review meal' }).click();
  await expect(page.getByRole('heading', { name: 'Check your meal' })).toBeFocused();
}
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const save = (page: Page) => review(page).getByRole('button', { name: 'Save meal' }).click();

test('the example is read, checked, saved and counted', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition');
  await read(page, '2 roti, dal, 100g paneer');
  await expect(review(page).getByLabel('Grams of Plain commercial roti')).toHaveValue('80');
  await expect(review(page).getByLabel('Grams of Boiled lentils')).toHaveValue('120');
  await expect(review(page).getByText(/You gave no amount, so this is one portion/)).toBeVisible();
  await expect(review(page).getByLabel('Grams of Plain paneer')).toHaveValue('100');
  await expect(review(page).getByText(/UK reference estimate: 26 g protein and 328 calories in 100 g/)).toBeVisible();
  await expect(review(page).getByRole('link', { name: 'CoFID 2021, food 12-495' })).toHaveAttribute('href', /^https:\/\/www\.gov\.uk\//);
  await expect(page.getByRole('link', { name: 'Open Government Licence v3.0' })).toBeVisible();
  // Roti 9 g, lentils 10.8 g and paneer 26 g.
  await expect(review(page).getByText('About 46 g protein, 705 calories')).toBeVisible();
  await expect(review(page).getByText(/Not counted/)).toHaveCount(0);
  await expect(today(page).getByText('No meals yet today.')).toBeVisible();
  await noOverflow(page);
  await save(page);
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeFocused();
  await expect(today(page).getByRole('definition').first()).toHaveText('46 g');
  await expect(today(page).getByText(/Plain paneer 100 g/)).toBeVisible();
  await expect(page.getByLabel('What did you eat?')).toHaveValue('');
  await noOverflow(page);
});

test('paneer can be edited, kept after a reload, and removed without touching other meals', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/nutrition');
  await today(page).getByRole('button', { name: 'Keep my meals in this browser' }).click();
  await read(page, '100 g dahi');
  await save(page);
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeFocused();
  await expect(today(page).getByText(/Plain whole curd 100 g/)).toBeVisible();
  await read(page, 'पनीर १०० ग्राम');
  await expect(review(page).getByText('About 26 g protein, 328 calories')).toBeVisible();
  await review(page).getByLabel('Grams of Plain paneer').fill('62.5');
  await expect(review(page).getByText('About 16 g protein, 205 calories')).toBeVisible();
  await review(page).getByLabel('Grams of Plain paneer').fill('150');
  await expect(review(page).getByText('About 39 g protein, 492 calories')).toBeVisible();
  await review(page).getByLabel('Day', { exact: true }).selectOption({ index: 1 });
  await save(page);
  await expect(page.getByText('History (1 day)')).toBeVisible();
  await page.reload();
  await page.getByText('History (1 day)').click();
  await expect(page.getByText('About 39 g protein, 492 calories').first()).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: /^Remove .*Plain paneer 150 g/ }).click();
  await expect(page.getByRole('button', { name: /^Remove .*Plain paneer/ })).toHaveCount(0);
  await page.reload();
  await expect(today(page).getByText(/Plain whole curd 100 g/)).toBeVisible();
  await expect(page.getByText(/Plain paneer/)).toHaveCount(0);
});

test('pack values can replace the reference values', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition');
  await read(page, '200 g paneer');
  await review(page).getByRole('button', { name: 'Use my pack values for Plain paneer' }).click();
  await expect(review(page).getByLabel('Protein in 100 g')).toBeFocused();
  await review(page).getByLabel('Protein in 100 g').fill('20');
  await expect(review(page).getByText(/Not counted: calories for 1 food/)).toBeVisible();
  await review(page).getByLabel('Calories in 100 g').fill('290');
  await expect(review(page).getByText('About 40 g protein, 580 calories')).toBeVisible();
  await noOverflow(page);
  await save(page);
  await expect(today(page).getByText(/Plain paneer 200 g/)).toBeVisible();
});

test('a dish with paneer stays unknown, and a food with no weight asks for grams', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '200 g palak paneer, 2 naan');
  await expect(review(page).getByLabel('Grams of palak paneer')).toHaveValue('200');
  await expect(review(page).getByText(/We have no food values for this/)).toBeVisible();
  await expect(review(page).getByLabel('Grams of Naan')).toHaveValue('');
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Fix the marked foods first.');
  await review(page).getByLabel('Add another food').selectOption('Plain paneer');
  await review(page).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(review(page).getByLabel('Grams of Plain paneer')).toHaveValue('');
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
  await read(page, '100g halwa');
  await review(page).getByLabel(/^Food for/).selectOption('tofu');
  await expect(review(page).getByLabel('Grams of Firm tofu')).toHaveValue('100');
  await review(page).getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('What did you eat?')).toBeFocused();
  await expect(page.getByLabel('What did you eat?')).toHaveValue('100g halwa');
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

  // Paneer is milk. We do not know all that is in a recipe or an unknown food, so they ask too.
  await read(page, '100g paneer, 100g chicken biryani, 100g halwa, 100g rice');
  await expect(review(page).getByText(/Allergy check: Plain paneer, Chicken biryani, halwa\./)).toBeVisible();
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Confirm the allergy check first.');
  await expect(meals).toHaveCount(2);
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

test('homemade paratha and paneer count together without pack entry', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '100g homemade paratha, 150g paneer');
  await expect(review(page).getByText('About 47 g protein, 825 calories')).toBeVisible();
  await save(page);
  await expect(today(page).getByRole('definition').first()).toHaveText('47 g');
  await noOverflow(page);
});
