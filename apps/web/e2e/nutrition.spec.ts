import { expect, test, type Page } from '@playwright/test';

// New-user path M4 (docs/plans/new-user-path.md, section 4): nutrition guides and on-device calculators.
test('the nutrition hub lists the guides and calculators, with the medical note and no calorie targets', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('note')).toContainText('Not medical advice');
  for (const g of ['Protein for training', 'Water and hydration', 'Eating around training', 'Building a plate']) await expect(page.getByRole('link', { name: new RegExp(g) })).toBeVisible();
  for (const path of ['/nutrition', '/nutrition/protein', '/nutrition/water', '/learn/sc/building-a-plate']) {
    await page.goto(path);
    // The disclaimer says "no calorie targets"; what must never appear is a calorie number.
    await expect(page.locator('body')).not.toContainText(/kcal|\d\s*calories/i);
  }
});

test('a guide opens on the lesson page', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByRole('link', { name: /Protein for training/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Protein for training' })).toBeVisible();
  await expect(page.locator('body')).toContainText('1.4 to 2.0 g per kg');
});

test('every nutrition control is off until the page is ready, and links still work', async ({ browser, page }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const still = await context.newPage();
  for (const [path, label] of [
    ['/nutrition', 'This meal (₹)'],
    ['/nutrition/protein', 'Body weight (kg)'],
    ['/nutrition/water', 'Body weight (kg)'],
  ] as const) {
    await still.goto(path);
    await expect(still.getByLabel(label)).toBeDisabled();
    // Also covers controls inside closed sections, such as the journal settings.
    await expect(still.locator('main :is(button, input, select, textarea):enabled')).toHaveCount(0);
    await page.goto(path);
    await expect(page.getByLabel(label)).toBeEnabled();
    await expect(page.locator('main :is(button, input, select, textarea):disabled')).toHaveCount(0);
  }
  await still.goto('/nutrition');
  await still.getByText('More tools', { exact: true }).click();
  // Without JavaScript, these sections still say what they are for, and what the journal keeps.
  await still.getByText('Place, time and order').click();
  await expect(still.getByText('These choices need JavaScript.')).toBeVisible();
  await still.getByText('Journal settings', { exact: true }).click();
  await expect(still.getByText(/^These settings need JavaScript\..*not encrypted/)).toBeVisible();
  await still.getByRole('link', { name: 'Protein calculator', exact: true }).click();
  await expect(still).toHaveURL(/\/nutrition\/protein$/);
  await context.close();
});

test('the protein calculator gives a range and refuses an odd weight', async ({ page }) => {
  await page.goto('/nutrition/protein');
  const weight = page.getByLabel('Body weight (kg)');
  await weight.fill('70');
  const out = page.getByRole('definition').first();
  await expect(page.getByLabel('Your protein range')).toContainText('100 to 140 g');
  await expect(page.getByLabel('Your protein range')).toContainText('3 meals: 34 to 46 g each');
  await expect(page.getByLabel('Your protein range')).toContainText('4 meals: 25 to 35 g each');
  await weight.fill('62,5');
  await expect(page.getByLabel('Your protein range')).toContainText('90 to 125 g');
  await weight.fill('20');
  await expect(page.getByText('Enter a body weight between 35 and 200 kg.')).toBeVisible();
  await expect(out).toBeHidden();
});

test('the water calculator plans the day, warns at 2% and refuses at 5%', async ({ page }) => {
  await page.goto('/nutrition/water');
  await page.getByLabel('Body weight (kg)').fill('50');
  const plan = page.getByLabel('Your water plan');
  await expect(plan).toContainText('250 to 350 ml');
  // No daily amount until the person picks a group.
  await expect(plan).not.toContainText('Each day');
  await page.getByLabel('Women').check({ force: true });
  await expect(plan).toContainText('About 2 L');
  await page.getByLabel('Before training (kg)').fill('50');
  await expect(page.getByText(/Add your weight after training/)).toBeVisible();
  await page.getByLabel('After training (kg)').fill('50');
  await expect(page.getByText(/Your weight did not change/)).toBeVisible();
  await page.getByLabel('After training (kg)').fill('50,5');
  await expect(page.getByText(/You weigh more than before/)).toBeVisible();
  await page.getByLabel('After training (kg)').fill('49');
  await expect(plan).toContainText('1.25 to 1.5 L, spread over at least 2 hours');
  await expect(page.getByText(/You lost 2% of your weight/)).toBeVisible();
  await page.getByLabel('After training (kg)').fill('47.5');
  await expect(page.getByText(/get medical help/)).toBeVisible();
  await expect(plan).toBeHidden();
});

test('the meal box is on the first phone screen, the tools are closed, and nothing overflows', async ({ page }) => {
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 675 });
    await page.goto('/nutrition');
    await expect(page.getByLabel('What did you eat?')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Review meal' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByLabel('This meal (₹)')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.getByText('More tools', { exact: true }).click();
    for (const name of ['Protein calculator', 'Water calculator']) await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('a link to the planner opens More tools', async ({ page }) => {
  await page.goto('/learn/sc/building-a-plate');
  await page.getByRole('link', { name: 'Choose a meal' }).click();
  await expect(page.getByLabel('This meal (₹)')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Choose a meal' })).toBeInViewport();
});

test('a budget option opens an editable plate', async ({ page }) => {
  await page.goto('/nutrition#plate');
  const choose = page.getByRole('button', { name: /^Choose / });
  await expect(choose).toHaveCount(3);
  await page.getByLabel('This meal (₹)').fill('1');
  await expect(page.getByText(/No plate fits ₹1\. The cheapest one/)).toBeVisible();
  await expect(choose).toHaveCount(0);
  await page.getByLabel('This meal (₹)').fill('60');
  await choose.first().click();

  const plate = page.getByRole('region', { name: 'My plate' });
  await expect(plate.getByRole('heading', { name: 'My plate' })).toBeFocused();
  await expect(plate.getByText(/^Total: about ₹/)).toBeVisible();
  const grams = plate.getByRole('textbox').first();
  await grams.fill('');
  await expect(plate.getByText('Correct the grams to see the total.')).toBeVisible();
  await grams.fill('1000');
  await expect(plate.getByText(/over your amount/)).toBeVisible();
  await plate.getByRole('button', { name: /^Remove / }).first().click();
  await expect(plate.getByText('Thali Fix:')).toBeVisible();
});

test('build my plate suggests one addition and respects exclusions', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Build my plate' }).click();
  const plate = page.getByRole('region', { name: 'My plate' });
  const add = plate.getByLabel('Add a food');
  await add.selectOption('curd');
  await plate.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(plate.getByLabel('Plain whole curd, grams')).toHaveValue('100');
  await expect(plate.getByRole('button', { name: /^Add / })).toHaveCount(1);

  await page.getByText('Leave out foods', { exact: true }).click();
  await page.getByLabel('Milk', { exact: true }).check();
  await expect(plate.getByText('Does not match your choices above: Plain whole curd.')).toBeVisible();
  await expect(add.locator('option[value="milk"]')).toHaveCount(0);
});

test('a swap can be undone, and a filter or price change keeps the plate', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Build my plate' }).click();
  const plate = page.getByRole('region', { name: 'My plate' });
  await plate.getByLabel('Add a food').selectOption('dal');
  await plate.getByRole('button', { name: 'Add', exact: true }).click();
  const dal = plate.getByLabel('Boiled lentils, grams');
  await expect(dal).toHaveValue('120');

  await plate.getByRole('button', { name: 'Swap Boiled lentils' }).click();
  await plate.getByRole('button', { name: /^Boiled chickpeas, 120 g/ }).click();
  await expect(dal).toHaveCount(0);
  await plate.getByRole('button', { name: /^Undo/ }).click();
  await expect(dal).toHaveValue('120');

  await page.getByText('Prices and food facts').click();
  await page.getByLabel('See or change a food').selectOption('dal');
  await page.getByLabel('You pay (₹)').fill('150');
  await page.getByLabel('For (grams)').fill('1000');
  await expect(plate.getByText('Total: about ₹7.20')).toBeVisible();

  await page.getByText('Place, time and order').click();
  await page.getByLabel('Where or when').selectOption('festival');
  await expect(plate.getByText('Does not match your choices above: Boiled lentils.')).toBeVisible();
  await expect(dal).toHaveValue('120');
  await page.getByLabel('Where or when').selectOption('home');
  await page.getByRole('button', { name: 'Use the sample price' }).click();
  await expect(plate.getByText('Total: about ₹14.40')).toBeVisible();
});

test('Fridge to Fit and family recipes lead to a plate and one grocery list', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Fridge to Fit' }).click();
  await page.getByLabel('A food at home').selectOption('dal');
  await page.getByRole('button', { name: 'I have this' }).click();
  await expect(page.getByRole('button', { name: /^Choose Boiled lentils/ })).toBeVisible();

  await page.getByRole('button', { name: 'Family recipes' }).click();
  await page.getByRole('button', { name: 'Put on grocery list: Dal chawal with palak', exact: true }).click();
  await page.getByText('Grocery list (5 foods)').click();
  const list = page.getByRole('region', { name: 'Grocery list' });
  await expect(list).toContainText('buy about 192 g uncooked');
  await expect(list).toContainText('Total: about ₹146.40');
  await page.getByLabel('People to cook for').fill('0');
  await expect(page.getByText('Enter a whole number from 1 to 20.')).toBeVisible();
  await expect(list).toContainText('Total: about ₹146.40');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  // Taking a recipe off removes the pressed button, so focus must land somewhere useful.
  await page.getByLabel('People to cook for').fill('4');
  await page.getByRole('button', { name: /^Put on grocery list: (?!Dal chawal)/ }).first().click();
  await page.getByRole('button', { name: 'Take off: Dal chawal with palak', exact: true }).press('Enter');
  await expect(page.locator('summary', { hasText: 'Grocery list (' })).toBeFocused();
  await page.getByRole('button', { name: /^Take off: / }).press('Enter');
  await expect(page.getByText('No recipes on your grocery list.')).toBeFocused();
});

test('typed food is checked before it reaches the plate, and works offline', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Type or scan' })).toBeEnabled();
  // The connection goes before food entry is first opened, so its code must already be here.
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByLabel('What is in your meal?').fill('do roti, 1 bowl chawal, dal makhani, no onion');
  await page.getByRole('button', { name: 'Read my meal' }).click();
  await expect(page.getByRole('heading', { name: 'Check your food' })).toBeFocused();
  await expect(page.getByText('2 ready, 1 to check.')).toBeVisible();
  await expect(page.getByLabel('Food for dal makhani')).toHaveValue('');
  await expect(page.getByText('Read as: do not add onion')).toBeVisible();
  const plate = page.getByRole('region', { name: 'My plate' });
  await expect(plate).toHaveCount(0);

  await page.getByRole('button', { name: 'Add 2 ready foods to my plate' }).click();
  await expect(plate.getByLabel('Cooked rice, grams')).toHaveValue('150');
  await expect(plate.getByRole('textbox')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await context.setOffline(false);
});

test('an excluded food cannot be added from text', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByText('Leave out foods', { exact: true }).click();
  await page.getByLabel('Milk', { exact: true }).check();
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByLabel('What is in your meal?').fill('100 g dahi');
  await page.getByRole('button', { name: 'Read my meal' }).click();
  await expect(page.getByText('Plain whole curd does not match your choices above')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add 100 g dahi to my plate' })).toHaveAttribute('aria-disabled', 'true');
});

test('a menu dish uses the menu price only when it is one plain food', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByRole('button', { name: 'Restaurant menu' }).click();
  await page.getByLabel('Menu text').fill('Plain rice ₹90\nDal makhani ₹220');
  await page.getByRole('button', { name: 'Read the menu' }).click();
  await expect(page.getByText('₹220, over your amount for this meal.')).toBeVisible();
  await expect(page.getByLabel('Food for Dal makhani')).toHaveValue('');
  await page.getByLabel('Grams for Plain rice').fill('200');
  await page.getByRole('button', { name: 'Add Plain rice to my plate' }).click();
  await expect(page.getByRole('region', { name: 'My plate' }).getByText(/^Total: about ₹90 /)).toBeVisible();
});

test('a refused camera leaves the barcode number, and a match needs confirming', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, {
      BarcodeDetector: class {
        static async getSupportedFormats(): Promise<string[]> {
          return ['ean_13'];
        }
        detect = async () => [];
      },
    });
    // WebKit on Windows has no navigator.mediaDevices, so define it instead of patching it.
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => Promise.reject(new DOMException('', 'NotAllowedError')) },
    });
  });
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByRole('button', { name: 'Barcode', exact: true }).click();
  await page.getByRole('button', { name: 'Scan with the camera' }).click();
  await expect(page.getByText(/Camera access is off/)).toBeVisible();

  const number = page.getByLabel('Barcode number');
  await number.fill('4006381333932');
  await page.getByRole('button', { name: 'Check number' }).click();
  await expect(page.getByText(/One digit looks wrong/)).toBeVisible();
  await number.fill('4006381333931');
  await page.getByRole('button', { name: 'Check number' }).click();
  await expect(page.getByText(/We do not know product 4006381333931/)).toBeVisible();
  await page.getByLabel('This pack is').selectOption('peanuts');
  await page.getByRole('button', { name: 'Confirm match' }).click();
  await expect(page.getByLabel('Food for Barcode 4006381333931')).toHaveValue('peanuts');
  await expect(page.getByLabel('Grams for Barcode 4006381333931')).toHaveValue('');
  await expect(page.getByRole('region', { name: 'My plate' })).toHaveCount(0);
});

test('a browser without barcode scanning still takes the number', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { BarcodeDetector: undefined }));
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByRole('button', { name: 'Barcode', exact: true }).click();
  await expect(page.getByText(/This browser cannot scan barcodes/)).toBeVisible();
  await expect(page.getByLabel('Barcode number')).toBeVisible();
});

test('photo suggestions are off in production, and download nothing before opt-in', async ({ page, context }) => {
  const files: string[] = [];
  context.on('request', (r) => {
    if (/nutrition-lab|form-engine|food-photo/.test(r.url())) files.push(r.url());
  });
  await context.route('**/nutrition-lab/**', (route) => route.abort());
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Type or scan' }).click();
  const photo = page.getByRole('button', { name: 'Photo (test)' });
  // CI tests the production build (playwright.config.ts).
  if (process.env.CI) {
    await expect(photo).toHaveCount(0);
    return;
  }
  await photo.click();
  const start = page.getByRole('button', { name: 'Download and turn on (about 36 MB)' });
  await expect(start).toBeVisible();
  expect(files).toEqual([]);
  await start.click();
  // Some browsers, such as Playwright WebKit on Windows, have no OffscreenCanvas and stop before the download.
  await expect(page.getByText(/Photo suggestions (could not start|do not work in this browser)/)).toBeVisible();
  await page.getByRole('button', { name: 'Type or dictate' }).click();
  await expect(page.getByLabel('What is in your meal?')).toBeVisible();
});

for (const missing of ['OffscreenCanvas', 'WebAssembly']) {
  test(`a browser without ${missing} never downloads the food model`, async ({ page, context }) => {
    test.skip(Boolean(process.env.CI), 'Photo suggestions are off in the production build that CI tests.');
    const files: string[] = [];
    context.on('request', (r) => {
      if (/nutrition-lab|form-engine/.test(r.url())) files.push(r.url());
    });
    await context.route('**/nutrition-lab/**', (route) => route.abort());
    await context.route('**/food-photo.js', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: `self.${missing} = undefined;\n${await response.text()}` });
    });
    await page.goto('/nutrition#plate');
    await page.getByRole('button', { name: 'Type or scan' }).click();
    await page.getByRole('button', { name: 'Photo (test)' }).click();
    await page.getByRole('button', { name: 'Download and turn on (about 36 MB)' }).click();
    await expect(page.getByText('Photo suggestions do not work in this browser. Type your food instead.')).toBeVisible();
    expect(files).toEqual([]);
    await page.getByRole('button', { name: 'Type or dictate' }).click();
    await expect(page.getByLabel('What is in your meal?')).toBeVisible();
  });
}

test('leaving the photo panel stops its worker', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'Photo suggestions are off in the production build that CI tests.');
  await page.addInitScript(() => {
    const log: string[] = [];
    const RealWorker = window.Worker;
    class FakeWorker {
      onmessage: ((e: { data: { ready: boolean } }) => void) | null = null;
      constructor(url: string | URL, options?: WorkerOptions) {
        if (!String(url).includes('food-photo')) return new RealWorker(url, options) as unknown as FakeWorker;
        log.push('start');
      }
      postMessage() {
        setTimeout(() => this.onmessage?.({ data: { ready: true } }));
      }
      terminate() {
        log.push('stop');
      }
    }
    Object.assign(window, { photoLog: log, Worker: FakeWorker });
  });
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByRole('button', { name: 'Photo (test)' }).click();
  await page.getByRole('button', { name: 'Download and turn on (about 36 MB)' }).click();
  await expect(page.getByLabel('Food photo')).toBeVisible();
  const log = () => page.evaluate(() => (window as unknown as { photoLog: string[] }).photoLog);
  expect(await log()).toEqual(['start']);
  await page.getByRole('button', { name: 'Eat within a budget' }).click();
  await expect.poll(log).toEqual(['start', 'stop']);
  // Coming back does not start it again without a press.
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await expect(page.getByRole('button', { name: 'Download and turn on (about 36 MB)' })).toBeVisible();
  expect(await log()).toEqual(['start', 'stop']);
});

test('food entry and long food lists are made on first use, then keep what was typed or picked', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Type or scan' })).toBeEnabled();
  const curd = page.locator('#plate option[value="curd"]');
  await expect(curd).toHaveCount(0);
  const meal = page.getByLabel('What is in your meal?');
  await expect(meal).toHaveCount(0);

  // The keyboard opens the section, and closing it keeps the choice.
  const prices = page.locator('summary', { hasText: 'Prices and food facts' });
  await prices.press('Enter');
  await expect(curd).toHaveCount(1);
  const food = page.getByLabel('See or change a food');
  await food.selectOption('curd');
  await prices.press('Enter');
  await expect(food).toBeHidden();
  await prices.press('Enter');
  await expect(food).toHaveValue('curd');

  await page.getByRole('button', { name: 'Type or scan' }).click();
  await meal.fill('2 roti');
  await page.getByRole('button', { name: 'Barcode', exact: true }).click();
  await page.getByLabel('Barcode number').fill('400638');
  await page.getByRole('button', { name: 'Family recipes' }).click();
  await expect(page.getByLabel('Barcode number')).toHaveCount(0);
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await expect(page.getByLabel('Barcode number')).toHaveValue('400638');
  await page.getByRole('button', { name: 'Type or dictate' }).click();
  await expect(meal).toHaveValue('2 roti');
});

test('a section opened before the page is ready still gets its food list', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\.js(\?|$)/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/nutrition', { waitUntil: 'commit' });
  await page.getByText('More tools', { exact: true }).click();
  await page.locator('summary', { hasText: 'Prices and food facts' }).click();
  await expect(page.getByLabel('See or change a food')).toBeDisabled();
  release();
  await page.getByLabel('See or change a food').selectOption('curd');
  await expect(page.getByText(/^Sample price: /)).toBeVisible();
});

test('the title shows at once, and the guides animation loads only near the guides', async ({ page }) => {
  const files: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/assets/moments/')) files.push(r.url());
  });
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Type or scan' })).toBeEnabled();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('animation-name', 'none');
  // Time for a load that should not happen.
  await page.waitForTimeout(500);
  expect(files).toEqual([]);
  await page.locator('#guides').scrollIntoViewIfNeeded();
  await expect.poll(() => files.some((url) => url.endsWith('/moments.js'))).toBe(true);
});

test('a browser without IntersectionObserver still shows the guides and the meal tools', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'IntersectionObserver');
  });
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Type or scan' })).toBeEnabled();
  await expect(page.locator('#guidesh')).toBeVisible();
  expect(errors.filter((e) => e.includes('IntersectionObserver'))).toEqual([]);
});

test('closed sections are filled on first use, also offline, and keep their choices', async ({ page, context }) => {
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Type or scan' })).toBeEnabled();
  const place = page.getByLabel('Where or when');
  const save = page.getByRole('button', { name: 'Save in this browser' });
  await expect(place).toHaveCount(0);
  await expect(save).toHaveCount(0);
  await context.setOffline(true);
  await page.getByText('Place, time and order').click();
  await place.selectOption('hostel');
  await page.getByText('Place, time and order (1)').click();
  await expect(place).toBeHidden();
  await page.getByText('Place, time and order (1)').click();
  await expect(place).toHaveValue('hostel');
  await page.getByText('Journal settings', { exact: true }).click();
  await expect(save).toBeVisible();
  // The barcode number is manual entry too, so it must also open offline.
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByRole('button', { name: 'Barcode', exact: true }).click();
  await expect(page.getByLabel('Barcode number')).toBeVisible();
  await context.setOffline(false);
});

/** A worker that names the given labels for any photo, so the test needs no model. */
async function fakePhoto(page: Page, results: { label: string; score: number }[]) {
  await page.addInitScript((given) => {
    const RealWorker = window.Worker;
    class FakeWorker {
      onmessage: ((e: { data: object }) => void) | null = null;
      constructor(url: string | URL, options?: WorkerOptions) {
        if (!String(url).includes('food-photo')) return new RealWorker(url, options) as unknown as FakeWorker;
      }
      postMessage(data: { init?: boolean }) {
        setTimeout(() => this.onmessage?.({ data: data.init ? { ready: true } : { results: given } }));
      }
      terminate() {}
    }
    Object.assign(window, { Worker: FakeWorker });
  }, results);
  await page.goto('/nutrition#plate');
  await page.getByRole('button', { name: 'Type or scan' }).click();
  await page.getByRole('button', { name: 'Photo (test)' }).click();
  await page.getByRole('button', { name: 'Download and turn on (about 36 MB)' }).click();
  // Any image the browser can open.
  await page.getByLabel('Food photo').setInputFiles('public/images/gym-curls.webp');
}

test('a weak photo guess says so, and nothing is added without the person', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'Photo suggestions are off in the production build that CI tests.');
  await fakePhoto(page, [{ label: 'Chili con carne', score: 0.17 }, { label: 'Rajma', score: 0.08 }]);
  await expect(page.getByText(/These are weak guesses and can be wrong/)).toBeVisible();
  const plate = page.getByRole('region', { name: 'My plate' });
  await expect(page.getByRole('heading', { name: 'Check your food' })).toHaveCount(0);
  await page.getByRole('button', { name: 'It is Rajma' }).click();
  await expect(page.getByLabel('Grams for Photo: Rajma')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Add Photo: Rajma to my plate' })).toHaveAttribute('aria-disabled', 'true');
  await expect(plate).toHaveCount(0);
});

test('a photo that is clearly something else gives no guess', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'Photo suggestions are off in the production build that CI tests.');
  await fakePhoto(page, [{ label: 'Jalebi', score: 0.5 }, { label: 'Rajma', score: 0.3 }]);
  await expect(page.getByText('No clear match. Type your food instead.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^It is / })).toHaveCount(0);
});

test('each guide links to its tool', async ({ page }) => {
  for (const [slug, name, href] of [
    ['protein-for-training', 'Work out your protein', '/nutrition/protein'],
    ['water-and-hydration', 'Work out your water', '/nutrition/water'],
    ['eating-around-training', 'Choose a meal', '/nutrition#plate'],
    ['building-a-plate', 'Choose a meal', '/nutrition#plate'],
  ] as const) {
    await page.goto(`/learn/sc/${slug}`);
    await expect(page.getByRole('link', { name })).toHaveAttribute('href', href);
  }
});

test('guides live under Nutrition and diet, not in the S&C exercise grid', async ({ page }) => {
  await page.goto('/learn/sc');
  const tiles = page.getByRole('region', { name: 'Strength & Conditioning exercises' });
  await expect(tiles.getByRole('link', { name: /Barbell deadlift/ })).toBeVisible();
  await expect(tiles.getByRole('link', { name: /Protein for training/ })).toHaveCount(0);
  await expect(page.getByText('Main muscle')).toBeVisible();

  await page.goto('/learn/sc/protein-for-training');
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Nutrition and diet' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'What did you eat?' })).toBeVisible();
});
