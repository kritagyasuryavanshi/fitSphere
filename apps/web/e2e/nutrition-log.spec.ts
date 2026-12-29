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
const choose = (page: Page, label: string) => review(page).getByLabel(/^Food for/).selectOption(label);
// Until the meal is ready the button is aria-disabled, but a press still says what is missing. Playwright would wait for it.
const save = (page: Page) => review(page).getByRole('button', { name: 'Save meal' }).click({ force: true });

test('the example is read, checked, saved and counted', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition');
  await read(page, '2 roti, dal, 100g paneer');
  await expect(review(page).getByLabel('Grams of Plain commercial roti')).toHaveValue('80');
  await expect(review(page).getByLabel('Grams of Boiled lentils')).toHaveValue('120');
  await expect(review(page).getByText(/You gave no amount, so this is one portion/)).toBeVisible();
  await expect(review(page).getByLabel('Grams of Paneer')).toHaveValue('100');
  await review(page).getByText('Indian pack estimate').click();
  await expect(review(page).getByText(/In 100 g: 18.2 g protein and 301 calories/)).toBeVisible();
  await expect(review(page).getByRole('link', { name: /Mother Dairy|Milky Mist|Amul/ })).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Open Government Licence v3.0' })).toBeVisible();
  // Roti 9 g, lentils 10.8 g and paneer 18.2 g.
  await expect(review(page).getByText('About 38 g protein, 678 calories')).toBeVisible();
  await expect(review(page).getByText(/Not counted/)).toHaveCount(0);
  await expect(today(page).getByText('No meals yet today.')).toBeVisible();
  await noOverflow(page);
  await save(page);
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeFocused();
  await expect(today(page).getByRole('definition').first()).toHaveText('38 g');
  await expect(today(page).getByText(/Paneer 100 g/)).toBeVisible();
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
  await expect(review(page).getByText('About 18 g protein, 301 calories')).toBeVisible();
  await review(page).getByLabel('Grams of Paneer').fill('62.5');
  await expect(review(page).getByText('About 11 g protein, 188 calories')).toBeVisible();
  await review(page).getByLabel('Grams of Paneer').fill('150');
  await expect(review(page).getByText('About 27 g protein, 452 calories')).toBeVisible();
  await review(page).getByLabel('Day', { exact: true }).selectOption({ index: 1 });
  await save(page);
  await expect(page.getByText('History (1 day)')).toBeVisible();
  await page.reload();
  await page.getByText('History (1 day)').click();
  await expect(page.getByText('About 27 g protein, 452 calories').first()).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: /^Remove .*Paneer 150 g/ }).click();
  await expect(page.getByRole('button', { name: /^Remove .*Paneer/ })).toHaveCount(0);
  await page.reload();
  await expect(today(page).getByText(/Plain whole curd 100 g/)).toBeVisible();
  await expect(page.getByText(/Paneer 150 g/)).toHaveCount(0);
});

test('pack values can replace the reference values', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition');
  await read(page, '200 g paneer');
  await review(page).getByText('Indian pack estimate').click();
  await review(page).getByRole('button', { name: 'Use my pack values for Paneer' }).click();
  await expect(review(page).getByLabel('Protein in 100 g')).toBeFocused();
  await review(page).getByLabel('Protein in 100 g').fill('20');
  await expect(review(page).getByText(/Not counted: calories for 1 food/)).toBeVisible();
  await review(page).getByLabel('Calories in 100 g').fill('290');
  await expect(review(page).getByText('About 40 g protein, 580 calories')).toBeVisible();
  await noOverflow(page);
  await save(page);
  await expect(today(page).getByText(/Paneer 200 g/)).toBeVisible();
});

test('another dish with paneer stays unknown, and a food with no weight asks for grams', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '200 g matar paneer, 2 naan');
  await expect(review(page).getByLabel('Grams of matar paneer')).toHaveValue('200');
  await expect(review(page).getByText(/We have no food values for this/)).toBeVisible();
  await expect(review(page).getByLabel('Grams of Naan')).toHaveValue('');
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Fix the marked foods first.');
  await review(page).getByLabel('Add another food').selectOption('Paneer');
  await review(page).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(review(page).getByLabel('Grams of Paneer')).toHaveValue('');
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
  await expect(review(page).getByText(/Allergy check: Paneer, Chicken biryani, halwa\./)).toBeVisible();
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Confirm the allergy check first.');
  await expect(meals).toHaveCount(2);
});

// The phone header and tab bar cover the page's edges, so a control must sit between them.
async function inReach(page: Page, name: string) {
  const box = (await review(page).getByRole('button', { name, exact: true }).boundingBox())!;
  const nav = await page.getByRole('navigation', { name: 'Browse' }).boundingBox();
  const header = (await page.getByRole('banner').boundingBox())!;
  expect(box.y, `${name} is below the header`).toBeGreaterThanOrEqual(header.y + header.height);
  expect(box.y + box.height, `${name} is above the tab bar`).toBeLessThanOrEqual(nav?.y ?? page.viewportSize()!.height);
}

for (const [width, height] of [[390, 675], [320, 568]]) {
  test(`a paneer dish is saved without a scroll or typed values at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/nutrition');
    await read(page, '150g paneer bhurji');
    await expect(review(page).getByText('About 16 g protein, 347 calories')).toBeVisible();
    await expect(review(page).getByText('Home recipe estimate')).toBeVisible();
    await inReach(page, 'Save meal');
    await noOverflow(page);
    await save(page);
    await expect(today(page).getByText(/Paneer bhurji 150 g/)).toBeVisible();

    // No weight: nothing is assumed, and the amount is one tap.
    await read(page, 'paneer');
    await expect(review(page).getByLabel('Grams of Paneer')).toHaveValue('');
    await inReach(page, 'Save meal');
    // Each button names its pack, so no pack size is assumed.
    for (const [part, grams, total] of [
      ['Quarter of a 200 g pack', '50', 'About 9 g protein, 151 calories'],
      ['Half of a 200 g pack', '100', 'About 18 g protein, 301 calories'],
      ['Whole of a 200 g pack', '200', 'About 36 g protein, 603 calories'],
      ['Quarter of a 500 g pack', '125', 'About 23 g protein, 377 calories'],
      ['Half of a 500 g pack', '250', 'About 46 g protein, 753 calories'],
      ['Whole of a 500 g pack', '500', 'About 91 g protein, 1507 calories'],
    ]) {
      const button = review(page).getByRole('button', { name: `${part}, ${grams} g`, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(review(page).getByLabel('Grams of Paneer')).toHaveValue(grams);
      await expect(review(page).getByText(total)).toBeVisible();
    }
    await inReach(page, 'Save meal');
    await review(page).getByLabel('Grams of Paneer').fill('80');
    await expect(review(page).getByText('About 15 g protein, 241 calories')).toBeVisible();
    await noOverflow(page);
  });
}

test('paneer tikka asks for dry pieces or gravy before it is saved', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '150g paneer tikka');
  await save(page);
  await expect(review(page).getByText('Choose dry pieces or gravy.')).toBeVisible();
  await review(page).getByRole('button', { name: 'With gravy' }).click();
  await expect(review(page).getByText('Protein and calories not known')).toBeVisible();
  await review(page).getByRole('button', { name: 'Dry pieces' }).click();
  await expect(review(page).getByText('About 27 g protein, 511 calories')).toBeVisible();
  await save(page);
  await expect(today(page).getByText(/Dry paneer tikka 150 g/)).toBeVisible();
});

test('a paneer dish needs a clear yes when milk is left out', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByText('Leave out foods', { exact: true }).click();
  await page.getByLabel('Milk', { exact: true }).check();
  await read(page, '100g paneer, 100g paneer bhurji, 100g palak paneer, 100g dry paneer tikka');
  await expect(review(page).getByText(/Allergy check: Paneer, Paneer bhurji, Palak paneer, Dry paneer tikka\./)).toBeVisible();
  await save(page);
  await expect(review(page).getByRole('alert')).toHaveText('Confirm the allergy check first.');
});

test('a meal saved with the UK paneer keeps its total and repeats, and new meals are offered one paneer', async ({ page }) => {
  // As an older version saved it. It is written once, so the reload reads what the page kept.
  await page.goto('/nutrition');
  await page.evaluate(() => {
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    localStorage.setItem('fitsphere.journal.guest', JSON.stringify({ version: 1, epoch: 'old', mode: 'simple', goal: null, meals: [{ id: 'old-1', day, slot: 'lunch', items: [['cofid-2021:12-495', 150]] }], water: {} }));
  });
  await page.reload();
  await expect(today(page).getByText('About 39 g protein, 492 calories')).toBeVisible();
  await page.getByRole('button', { name: 'Repeat: Plain paneer 150 g' }).click();
  await expect(review(page).getByText('UK reference estimate')).toBeVisible();
  await expect(review(page).getByText('About 39 g protein, 492 calories')).toBeVisible();
  await review(page).getByLabel('Grams of Plain paneer').fill('100');
  await expect(review(page).getByText('About 26 g protein, 328 calories')).toBeVisible();
  await save(page);
  await expect(today(page).getByRole('definition').first()).toHaveText('65 g');

  await read(page, 'paneer');
  await expect(review(page).locator('option', { hasText: /^(Plain )?paneer$/i })).toHaveText(['Paneer', 'Paneer']);
  await expect(review(page).locator('option[value="cofid-2021:12-495"]')).toHaveCount(0);
});

for (const [width, height] of [[390, 675], [320, 568]]) {
  test(`roti keeps its count, and the dish needs one tap at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/nutrition');
    for (const [meal, dish, small] of [
      ['2 roti palak paneer', 'Palak paneer', 'About 16 g protein, 379 calories'],
      ['दो रोटी पनीर भुर्जी', 'Paneer bhurji', 'About 20 g protein, 469 calories'],
    ]) {
      await read(page, meal);
      await expect(review(page).getByLabel('Grams of Plain commercial roti')).toHaveValue('80');
      await expect(review(page).getByLabel(`Grams of ${dish}`)).toHaveValue('');
      await expect(review(page).getByText(`Choose an amount for ${dish} to see the total.`)).toBeVisible();
      // Not even a part of the total, and no save that looks ready.
      await expect(review(page).getByText(/^About \d+ g protein/)).toHaveCount(0);
      await expect(review(page).getByRole('button', { name: 'Save meal' })).toHaveAttribute('aria-disabled', 'true');
      await review(page).getByRole('button', { name: 'Small, about 100 g' }).click();
      await expect(review(page).getByText(small)).toBeVisible();
      await expect(review(page).getByText(/to see the total/)).toHaveCount(0);
      await expect(review(page).getByRole('button', { name: 'Save meal' })).toHaveAttribute('aria-disabled', 'false');
      // The size can change, and an exact weight can replace it.
      await review(page).getByRole('button', { name: 'Large, about 200 g' }).click();
      await expect(review(page).getByLabel(`Grams of ${dish}`)).toHaveValue('200');
      await review(page).getByLabel(`Grams of ${dish}`).fill('62,5');
      await expect(review(page).getByRole('button', { name: 'Large, about 200 g' })).toHaveAttribute('aria-pressed', 'false');
      await noOverflow(page);
      await review(page).getByRole('button', { name: 'Back' }).click();
    }
  });

  test(`the tikka question comes first, keeps the weight, and leaves Save in reach at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/nutrition');
    await read(page, '150g paneer tikka');
    await expect(review(page).getByText('Choose dry pieces or gravy to see the total.')).toBeVisible();
    await expect(review(page).getByText(/How much|how much/)).toHaveCount(0);
    await inReach(page, 'Save meal');
    for (const [button, name] of [['With gravy', 'paneer tikka with gravy'], ['Dry pieces', 'Dry paneer tikka']]) {
      await review(page).getByRole('button', { name: button }).click();
      await expect(review(page).getByLabel(`Grams of ${name}`)).toHaveValue('150');
      const heading = review(page).getByRole('heading', { name, exact: true });
      await expect(heading).toBeVisible();
      expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).textOverflow !== 'ellipsis')).toBe(true);
      await noOverflow(page);
      await inReach(page, 'Save meal');
    }
    await review(page).getByRole('button', { name: 'Back' }).click();

    // With no weight there is one question at a time.
    await read(page, 'paneer tikka');
    await expect(review(page).getByRole('button', { name: /about 100 g/ })).toHaveCount(0);
    await review(page).getByRole('button', { name: 'Dry pieces' }).click();
    await review(page).getByRole('button', { name: 'Regular, about 150 g' }).click();
    await expect(review(page).getByText('About 27 g protein, 511 calories')).toBeVisible();
    await inReach(page, 'Save meal');
  });
}

test('switching the food keeps a typed weight, drops a size, and is not undone by the tikka question', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '62,5 g paneer tikka');
  await review(page).getByRole('button', { name: 'Dry pieces' }).click();
  await review(page).getByText('Change food').click();
  await review(page).getByLabel(/^Food for/).focus();
  await choose(page, 'Palak paneer');
  await expect(review(page).getByLabel('Grams of Palak paneer')).toHaveValue('62.5');
  await expect(review(page).getByRole('button', { name: 'Dry pieces' })).toHaveCount(0);
  await expect(review(page).getByRole('button', { name: 'With gravy' })).toHaveCount(0);
  // The list stays open and keeps the focus after a choice.
  await expect(review(page).getByLabel(/^Food for/)).toBeFocused();
  await review(page).getByRole('button', { name: 'Back' }).click();

  await read(page, 'paneer bhurji');
  await review(page).getByRole('button', { name: 'Large, about 200 g' }).click();
  await review(page).getByText('Change food').click();
  await choose(page, 'Paneer');
  await expect(review(page).getByLabel('Grams of Paneer')).toHaveValue('');
  await expect(review(page).getByRole('button', { name: 'Half of a 200 g pack, 100 g' })).toBeVisible();
});

test('pack values typed for dry tikka never move to the gravy dish', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '150g paneer tikka');
  await review(page).getByRole('button', { name: 'Dry pieces' }).click();
  await review(page).getByText('Home recipe estimate').click();
  await review(page).getByRole('button', { name: 'Use my pack values for Dry paneer tikka' }).click();
  await review(page).getByLabel('Protein in 100 g').fill('20');
  await expect(review(page).getByText('About 30 g protein')).toBeVisible();
  await expect(review(page).getByRole('button', { name: 'With gravy' })).toHaveCount(0);
});

test('water is one press, and history is kept only after a choice', async ({ page }) => {
  await page.goto('/nutrition');
  await today(page).getByRole('button', { name: '+ 250 ml water' }).click();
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
  // Said before the save, with the choice beside it.
  await expect(review(page).getByText(/^Not kept yet/)).toBeVisible();
  await expect(review(page).getByRole('button', { name: 'Keep my meals in this browser' })).toBeVisible();
  await save(page);
  await expect(today(page).getByText(/Paneer 100 g/)).toBeVisible();
  expect(sent.filter((r) => /paneer/i.test(r))).toEqual([]);
});

test('homemade paratha and paneer count together without pack entry', async ({ page }) => {
  await page.goto('/nutrition');
  await read(page, '100g homemade paratha, 150g paneer');
  await expect(review(page).getByText('About 35 g protein, 785 calories')).toBeVisible();
  await save(page);
  await expect(today(page).getByRole('definition').first()).toHaveText('35 g');
  await noOverflow(page);
});
