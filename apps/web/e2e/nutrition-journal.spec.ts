import { expect, test, type Page } from '@playwright/test';

// Phase 4 of docs/plans/nutrition-four-phases.md: the optional journal, kept on the device only.
const journal = (page: Page) => page.getByRole('region', { name: 'Food journal' });
const settings = (page: Page) => journal(page).getByText('Journal settings', { exact: true });
const saved = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('fitsphere.journal.')).sort());
const mealButtons = (page: Page) => journal(page).getByRole('button', { name: /^Remove (breakfast|lunch|snack|dinner)/ });

/** Puts 100 g of curd on the plate (₹12, 61 kcal). */
async function plateCurd(page: Page) {
  await page.getByRole('button', { name: 'Build my plate' }).click();
  const plate = page.getByRole('region', { name: 'My plate' });
  await plate.getByLabel('Add a food').selectOption('curd');
  await plate.getByRole('button', { name: 'Add', exact: true }).click();
}
async function logPlate(page: Page, slot = 'dinner') {
  await journal(page).getByRole('button', { name: 'Log this meal' }).click();
  await journal(page).getByLabel('Meal', { exact: true }).selectOption(slot);
  await journal(page).getByRole('button', { name: 'Yes, log it' }).click();
}
async function startSaving(page: Page) {
  await settings(page).click();
  await journal(page).getByRole('button', { name: 'Save in this browser' }).click();
  await expect(journal(page).getByText('Saving is on. Your journal is kept')).toBeVisible();
}
async function erase(page: Page) {
  await journal(page).getByRole('button', { name: 'Erase my journal' }).click();
  await journal(page).getByRole('button', { name: 'Yes, erase' }).click();
  await expect(journal(page).getByText('Erased. Saving is off.')).toBeVisible();
}
/** A session cookie with only a user id. No real account is needed, and the app's own sign-in ignores it. */
async function setAccount(page: Page, id: string) {
  const encode = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url');
  await page.context().addCookies([{ name: 'sb-journaltest-auth-token', value: `base64-${encode({ access_token: `h.${encode({ sub: id })}.s` })}`, url: page.url() }]);
}
const comeBack = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('focus')));

test('logging needs a confirmation, can be undone, and is gone after a reload', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Repeat my usual' })).toHaveCount(0);
  await plateCurd(page);
  await journal(page).getByRole('button', { name: 'Log this meal' }).click();
  await expect(journal(page).getByText('Log these foods?')).toBeFocused();
  await journal(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(mealButtons(page)).toHaveCount(0);

  await logPlate(page);
  await expect(journal(page).getByRole('heading', { name: 'Food journal' })).toBeFocused();
  await expect(mealButtons(page)).toHaveCount(1);
  await expect(page.locator('body')).not.toContainText('kcal');
  await journal(page).getByRole('button', { name: 'Undo last journal change' }).click();
  await expect(mealButtons(page)).toHaveCount(0);

  await logPlate(page);
  expect(await saved(page)).toEqual([]);
  await page.reload();
  await expect(journal(page)).toBeVisible();
  await expect(mealButtons(page)).toHaveCount(0);
});

test('saving is a separate choice, comes back after a reload, and erasing removes it', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await startSaving(page);
  expect(await saved(page)).toEqual(['fitsphere.journal.guest']);
  await page.reload();
  await expect(mealButtons(page)).toHaveCount(1);
  await settings(page).click();
  await erase(page);
  expect(await saved(page)).toEqual([]);
  await expect(mealButtons(page)).toHaveCount(0);
  await expect(journal(page).getByRole('button', { name: 'Undo last journal change' })).toHaveCount(0);
  await page.reload();
  await expect(journal(page)).toBeVisible();
  await expect(mealButtons(page)).toHaveCount(0);
});

test('two tabs share one history, and an old tab cannot bring back erased meals', async ({ page, context }) => {
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await startSaving(page);
  const other = await context.newPage();
  await other.goto('/nutrition#plate');
  await expect(mealButtons(other)).toHaveCount(1);
  await plateCurd(other);
  await logPlate(other, 'lunch');
  await expect(mealButtons(page)).toHaveCount(2);

  await mealButtons(other).first().click();
  await expect(journal(other).getByRole('button', { name: 'Undo last journal change' })).toBeVisible();
  await erase(page);
  await expect(mealButtons(other)).toHaveCount(0);
  await expect(journal(other).getByRole('button', { name: 'Undo last journal change' })).toHaveCount(0);
  expect(await saved(page)).toEqual([]);
});

test('a tab that missed the erase refuses to write', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await startSaving(page);
  // The same tab gets no storage event, as when an event has not arrived yet.
  await page.evaluate(() => localStorage.removeItem('fitsphere.journal.guest'));
  await mealButtons(page).first().click();
  await expect(journal(page).getByText(/Your saved history changed in another tab/)).toBeVisible();
  await expect(mealButtons(page)).toHaveCount(0);
  expect(await saved(page)).toEqual([]);
});

/** Holds the journal's lock, as another tab does while it writes. */
const holdLock = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((held) => {
        void navigator.locks.request('fitsphere.journal.guest', () => {
          held();
          return new Promise<void>((freeLock) => Object.assign(window, { freeLock }));
        });
      }),
  );
const freeLock = (page: Page) => page.evaluate(() => (window as unknown as { freeLock: () => void }).freeLock());
const waterSaved = (page: Page) =>
  page.evaluate(() => {
    const { water } = JSON.parse(localStorage.getItem('fitsphere.journal.guest') ?? '{"water":{}}') as { water: Record<string, number> };
    return Object.values(water).reduce((sum, ml) => sum + ml, 0);
  });

test('two tabs that log water at the same moment both count', async ({ page, context }) => {
  await page.goto('/nutrition#plate');
  await settings(page).click();
  await journal(page).getByRole('button', { name: 'Smart', exact: true }).click();
  await journal(page).getByRole('button', { name: 'Save in this browser' }).click();
  await expect(journal(page).getByText('Saving is on. Your journal is kept')).toBeVisible();
  const other = await context.newPage();
  await other.goto('/nutrition#plate');
  const water = (p: Page) => journal(p).getByRole('button', { name: 'Log 250 ml of water' });
  await expect(water(other)).toBeVisible();
  for (let pair = 1; pair <= 12; pair++) {
    await Promise.all([page, other].map((p) => water(p).evaluate((el: HTMLElement) => el.click())));
    await expect.poll(() => waterSaved(page)).toBe(pair * 500);
  }
  await expect(journal(page).getByText('Water today: 6000 ml logged')).toBeVisible();
  await expect(journal(other).getByText('Water today: 6000 ml logged')).toBeVisible();
});

test('a change that waited for its turn is refused when the history was erased meanwhile', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await startSaving(page);
  await holdLock(page);
  await mealButtons(page).first().click();
  await expect(mealButtons(page)).toHaveCount(1);
  await page.evaluate(() => localStorage.removeItem('fitsphere.journal.guest'));
  await freeLock(page);
  await expect(journal(page).getByText(/Your saved history changed in another tab/)).toBeVisible();
  expect(await saved(page)).toEqual([]);
});

test('pressing twice while waiting logs one meal and undoes one change', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await settings(page).click();
  await journal(page).getByRole('button', { name: 'Smart', exact: true }).click();
  await journal(page).getByRole('button', { name: 'Save in this browser' }).click();
  await expect(journal(page).getByText('Saving is on. Your journal is kept')).toBeVisible();

  await journal(page).getByRole('button', { name: 'Log this meal' }).click();
  await holdLock(page);
  const yes = journal(page).getByRole('button', { name: 'Yes, log it' });
  await yes.click();
  await yes.click();
  await freeLock(page);
  await expect(journal(page).getByText(/^Logged as /)).toBeVisible();

  const water = journal(page).getByRole('button', { name: 'Log 250 ml of water' });
  await water.click();
  await expect.poll(() => waterSaved(page)).toBe(250);
  await water.click();
  await expect.poll(() => waterSaved(page)).toBe(500);
  await holdLock(page);
  const undo = journal(page).getByRole('button', { name: 'Undo last journal change' });
  await undo.click();
  await undo.click();
  await freeLock(page);
  await expect(journal(page).getByText('Undone.')).toBeVisible();
  // Waits for any second change in the queue.
  await page.evaluate(() => navigator.locks.request('fitsphere.journal.guest', () => undefined));
  expect(await waterSaved(page)).toBe(250);
  await expect(mealButtons(page)).toHaveCount(1);
});

test('a browser without locks does not save, but the journal works in the tab and can be erased', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined }));
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await settings(page).click();
  await journal(page).getByRole('button', { name: 'Save in this browser' }).click();
  await expect(journal(page).getByText(/cannot save your journal safely/)).toBeVisible();
  await expect(mealButtons(page)).toHaveCount(1);
  expect(await saved(page)).toEqual([]);
  await erase(page);
  await expect(mealButtons(page)).toHaveCount(0);
});

test('a browser that refuses to erase says so and keeps showing the history', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.removeItem = () => {
      throw new DOMException('', 'SecurityError');
    };
  });
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await startSaving(page);
  await journal(page).getByRole('button', { name: 'Erase my journal' }).click();
  await journal(page).getByRole('button', { name: 'Yes, erase' }).click();
  await expect(journal(page).getByText(/did not let us erase the history/)).toBeVisible();
  await expect(mealButtons(page)).toHaveCount(1);
  expect(await saved(page)).toEqual(['fitsphere.journal.guest']);
});

test('the ways to start are off until the page is ready', async ({ browser, page }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const still = await context.newPage();
  await still.goto('/nutrition#plate');
  // Without JavaScript, some browsers leave More tools closed, so the button can be hidden.
  await expect(still.getByRole('button', { name: 'Build my plate', includeHidden: true })).toBeDisabled();
  await context.close();
  await page.goto('/nutrition#plate');
  await expect(page.getByRole('button', { name: 'Build my plate' })).toBeEnabled();
});

test('each account has its own journal, and signing out hides it', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await setAccount(page, 'aaaaaaaa-0000-4000-8000-000000000001');
  await page.reload();
  await plateCurd(page);
  await logPlate(page);
  await startSaving(page);
  expect(await saved(page)).toEqual(['fitsphere.journal.user-aaaaaaaa-0000-4000-8000-000000000001']);

  // Another account signs in from another tab, and this tab has not noticed yet.
  await setAccount(page, 'bbbbbbbb-0000-4000-8000-000000000002');
  await mealButtons(page).first().click();
  await expect(mealButtons(page)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'My plate' })).toHaveCount(0);

  await page.context().clearCookies();
  await comeBack(page);
  await expect(mealButtons(page)).toHaveCount(0);
  await setAccount(page, 'aaaaaaaa-0000-4000-8000-000000000001');
  await page.reload();
  await expect(mealButtons(page)).toHaveCount(1);
});

test('a browser that refuses storage keeps the journal working in the tab', async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('fitsphere.journal.')) throw new DOMException('', 'QuotaExceededError');
      setItem.call(this, key, value);
    };
  });
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await settings(page).click();
  await journal(page).getByRole('button', { name: 'Save in this browser' }).click();
  await expect(journal(page).getByText(/did not let us save this/)).toBeVisible();
  await expect(mealButtons(page)).toHaveCount(1);
  expect(await saved(page)).toEqual([]);
});

test('the day changes at midnight, and the confirmed date stays the same', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 23, 23, 58) });
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await journal(page).getByRole('button', { name: 'Log this meal' }).click();
  const day = journal(page).getByLabel('Day', { exact: true });
  await expect(day).toHaveValue('2026-12-23');
  await page.clock.fastForward('05:00');
  await expect(day.locator('option')).toHaveCount(2);
  await expect(day.locator('option').first()).toHaveAttribute('value', '2026-12-24');
  await expect(day).toHaveValue('2026-12-23');
  await journal(page).getByRole('button', { name: 'Yes, log it' }).click();
  await expect(journal(page).getByText('No food logged.')).toBeVisible();
  await expect(journal(page).getByText('Earlier days (1)')).toBeVisible();
});

test('a repeat follows the choices and prices of now', async ({ page }) => {
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await page.getByRole('region', { name: 'My plate' }).getByRole('button', { name: 'Remove Plain whole curd' }).click();
  await page.getByRole('button', { name: 'Repeat my usual' }).click();
  const repeat = page.getByRole('button', { name: 'Repeat and edit usual meal 1' });
  const usual = page.getByRole('region', { name: 'Meals you log' });

  await page.getByLabel('This meal (₹)').fill('11');
  await expect(repeat).toHaveAttribute('aria-disabled', 'true');
  await expect(usual.getByText(/over your amount/)).toBeVisible();
  await page.getByLabel('This meal (₹)').fill('60');
  await page.getByText('Leave out foods', { exact: true }).click();
  await page.getByLabel('Milk', { exact: true }).check();
  await expect(usual.getByText(/Does not match your choices/)).toBeVisible();
  await repeat.click({ force: true });
  await expect(page.getByLabel('Plain whole curd, grams')).toHaveCount(0);
  await page.getByLabel('Milk', { exact: true }).uncheck();
  await repeat.click();
  await expect(page.getByLabel('Plain whole curd, grams')).toHaveValue('100');
  // Repeating fills the plate and logs nothing.
  await expect(mealButtons(page)).toHaveCount(1);
});

test('Smart and Advanced add numbers, keep missing days unknown, and fit a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await page.goto('/nutrition#plate');
  await plateCurd(page);
  await logPlate(page);
  await settings(page).click();
  await journal(page).getByRole('button', { name: 'Smart', exact: true }).click();
  await expect(journal(page).getByText('Water today: unknown, nothing logged')).toBeVisible();
  await journal(page).getByRole('button', { name: 'Log 250 ml of water' }).click();
  await expect(journal(page).getByText('Water today: 250 ml logged')).toBeVisible();
  const goal = journal(page).getByLabel(/My own protein goal/);
  await goal.fill('5');
  await journal(page).getByRole('button', { name: 'Set goal' }).click();
  await expect(journal(page).getByText('Enter 20 to 300 g.')).toBeVisible();
  await goal.fill('90');
  await journal(page).getByRole('button', { name: 'Set goal' }).click();
  await expect(journal(page).getByText('Your goal: 90 g a day.')).toBeVisible();
  await expect(journal(page)).not.toContainText('kcal');

  await journal(page).getByRole('button', { name: 'Advanced', exact: true }).click();
  await expect(journal(page).getByRole('row', { name: /My plate now 61/ })).toBeVisible();
  await expect(journal(page).getByRole('list', { name: 'Last seven days' }).getByText(/food unknown/)).toHaveCount(6);
  await expect(journal(page).getByText(/Average of the 1 day with food logged: about 61 kcal/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the shared text is exactly the preview, cancelling is safe, and nothing leaves by the network', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { sharedTexts: seen, cancelShare: true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async ({ text }: { text: string }) => {
        if ((window as unknown as { cancelShare: boolean }).cancelShare) throw new DOMException('', 'AbortError');
        seen.push(text);
      },
    });
  });
  await page.goto('/nutrition#plate');
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
  await plateCurd(page);
  await logPlate(page);
  await journal(page).getByText('Share with a coach').click();
  await journal(page).getByLabel('What to share').selectOption('7');
  await journal(page).getByRole('button', { name: 'See the text first' }).click();
  const share = journal(page).getByRole('button', { name: 'Share this text' });
  await share.click();
  await expect(journal(page).getByText('Cancelled. Nothing was shared.')).toBeVisible();
  await page.evaluate(() => Object.assign(window, { cancelShare: false }));
  await share.click();
  await expect(journal(page).getByText('Passed to the app you picked.')).toBeVisible();
  const preview = await journal(page).getByRole('region', { name: 'Text to share' }).textContent();
  expect(preview).toContain('Dinner: Plain whole curd 100 g');
  expect(await page.evaluate(() => (window as unknown as { sharedTexts: string[] }).sharedTexts)).toEqual([preview]);
  await startSaving(page);
  expect(sent.filter((r) => /curd|dinner/i.test(r))).toEqual([]);
});
