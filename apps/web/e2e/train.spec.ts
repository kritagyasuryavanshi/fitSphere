import { expect, test, type Page } from '@playwright/test';
import { admin, createUser, signInAs, signInWithEmail } from './helpers';

// Workout now (/train): sessions by time and equipment, and the athlete's own workout, saved in this browser only.
const ready = (page: Page) => page.getByRole('region', { name: 'What fits now' });
const open = (page: Page) => page.getByRole('region', { name: 'Open workout' });
const past = (page: Page) => page.getByRole('region', { name: 'Earlier workouts' });
const sets = (page: Page) => page.getByRole('list', { name: 'Sets logged' }).getByRole('listitem');
const trainKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('fitsphere.train.')).sort());

async function find(page: Page, minutes: string, place: string) {
  await ready(page).getByRole('combobox', { name: 'Time' }).selectOption(minutes);
  await ready(page).getByRole('combobox', { name: 'Equipment' }).selectOption(place);
  await ready(page).getByRole('button', { name: 'Find a session' }).click();
  await expect(page).toHaveURL(new RegExp(`/train\\?minutes=${minutes}&place=${place}&focus=any$`));
  await expect(ready(page).getByRole('combobox', { name: 'Time' })).toHaveValue(minutes);
  await expect(ready(page).getByRole('combobox', { name: 'Equipment' })).toHaveValue(place);
}

/** Starts an own workout: 2 sets of 8 at 40 kg, unless told otherwise. */
async function startOwn(page: Page, exercise: string, planned = '2') {
  await page.getByRole('button', { name: 'My own' }).click();
  const form = page.getByRole('region', { name: 'Your own workout' });
  await form.getByRole('textbox', { name: 'Exercise' }).fill(exercise);
  await form.getByRole('spinbutton', { name: 'Sets' }).fill(planned);
  await form.getByRole('spinbutton', { name: 'Reps' }).fill('8');
  await form.getByRole('textbox', { name: 'Load (kg)' }).fill('40');
  await form.getByRole('button', { name: 'Start with this exercise' }).click();
  await expect(open(page)).toContainText(exercise);
}

async function logOut(page: Page) {
  await page.goto('/account');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/');
}

test('15 minutes with no equipment gets an honest no, and an hour in a full gym gets sessions', async ({ page }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/train');

  await find(page, '15', 'bodyweight');
  await expect(ready(page)).toContainText('We have no reviewed session for this time, equipment and focus.');
  await expect(ready(page).getByRole('button', { name: /^Start/ })).toHaveCount(0);
  // The ways to train anyway stay on the page.
  await page.getByRole('button', { name: 'Timer' }).click();
  await expect(page.getByRole('region', { name: 'Boxing round timer' })).toBeVisible();
  await page.getByRole('button', { name: 'My own' }).click();
  await expect(page.getByRole('region', { name: 'Your own workout' })).toBeVisible();
  await page.getByRole('button', { name: 'Plan', exact: true }).click();

  await find(page, '60', 'full_gym');
  await expect(ready(page)).not.toContainText('We have no reviewed session');
  await expect(ready(page).getByRole('button', { name: /^Start/ }).first()).toBeVisible();
  // One plan that needs nothing, and one that needs the gym.
  for (const plan of ['Boxing Foundations', 'Gym Foundations']) await expect(ready(page)).toContainText(plan);
  await expect(ready(page)).not.toContainText('may run past');
});

test('an own workout survives a reload, counts a double tap once, and can be undone, finished early, repeated and erased', async ({ page }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/train');
  await startOwn(page, 'Bench press');
  await expect(page.getByRole('button', { name: 'Finish early' })).toBeDisabled();

  // Two real clicks in one go, before the page can draw again. A mouse double click could miss the button, which moves down.
  await page.getByRole('button', { name: 'Log set 1: 8 × 40 kg' }).evaluate((el: HTMLElement) => {
    el.click();
    el.click();
  });
  const repeat = page.getByRole('button', { name: 'Repeat set 2: 8 × 40 kg' });
  await expect(repeat).toBeVisible();
  await expect(sets(page)).toHaveText(['8 × 40 kg']);

  await page.reload();
  await expect(open(page)).toContainText('1 of 2 sets');
  await expect(sets(page)).toHaveCount(1);
  await repeat.click();
  await expect(sets(page)).toHaveCount(2);
  await expect(open(page)).toContainText('1 of 1 complete');
  await page.getByRole('button', { name: 'Undo last set' }).click();
  await expect(sets(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Finish early' }).click();
  await expect(open(page)).toHaveCount(0);
  await expect(past(page)).toContainText('0 of 1 complete');
  await page.reload();
  await expect(past(page).getByRole('listitem')).toHaveCount(1);

  // Again aims at what was done: the one set, with nothing logged yet.
  await past(page).getByRole('button', { name: /^Do it again/ }).click();
  await expect(open(page)).toContainText('0 of 1 sets');
  await expect(page.getByRole('button', { name: 'Log set 1: 8 × 40 kg' })).toBeVisible();

  // The way to erase that the privacy policy and the delete screen describe.
  await page.getByRole('button', { name: 'Discard workout' }).click();
  await page.getByRole('button', { name: 'Yes, discard it' }).click();
  await past(page).getByRole('button', { name: 'Erase this history' }).click();
  await past(page).getByRole('button', { name: 'Yes, erase it all' }).click();
  await expect(page.getByText('Erased from this browser.')).toBeVisible();
  await expect(past(page)).toHaveCount(0);
  expect(await trainKeys(page)).toEqual([]);
});

const rest = (page: Page) => page.getByRole('timer', { name: 'Rest left' });
const savedRest = (page: Page) => page.evaluate(() => sessionStorage.getItem('fitsphere.rest.v1'));
async function restLeft(page: Page) {
  const [m, s] = (await rest(page).innerText()).split(':').map(Number);
  return m! * 60 + s!;
}

test('the rest between sets catches up after a locked screen, ends, and can be skipped', async ({ page }) => {
  await page.clock.install();
  await signInAs(page, ['athlete']);
  await page.goto('/train');
  await startOwn(page, 'Bench press', '3');
  await expect(rest(page)).toHaveCount(0);

  await page.getByRole('button', { name: /^Log set 1/ }).click();
  await expect(page.getByText('Rest before set 2')).toBeVisible();
  await expect(rest(page)).toHaveText(/^1:(30|2\d)$/);
  // Like a locked phone: the time passes, but the page's timers run at most once.
  await page.clock.fastForward(50_000);
  await expect(rest(page)).toHaveText(/^0:(40|3\d|2\d)$/);
  await page.clock.fastForward(60_000);
  await expect(page.getByText('Rest over', { exact: true })).toBeVisible();
  await expect(rest(page)).toHaveText('0:00');

  await page.getByRole('button', { name: /^Repeat set 2/ }).click();
  await expect(page.getByText('Rest before set 3')).toBeVisible();
  await page.getByRole('button', { name: 'Skip rest' }).click();
  await expect(page.getByText('Rest over', { exact: true })).toBeVisible();
  await expect(sets(page)).toHaveCount(2);
  expect(await savedRest(page)).toBeNull();

  // No rest after the last planned set.
  await page.clock.fastForward(1_000);
  await page.getByRole('button', { name: /^Repeat set 3/ }).click();
  await expect(sets(page)).toHaveCount(3);
  await expect(rest(page)).toHaveCount(0);
});

test('a rest survives a reload, and an undo, a finish or a log out ends it', async ({ page, context }) => {
  test.slow(); // Three sign-ins and two reloads.
  const { email } = await createUser(['athlete']);
  await signInWithEmail(page, email);
  await page.goto('/train');
  await startOwn(page, 'Bench press', '3');

  // A bounced thumb is one set and one rest.
  await page.getByRole('button', { name: /^Log set 1/ }).evaluate((el: HTMLElement) => {
    el.click();
    el.click();
  });
  await expect(page.getByText('Rest before set 2')).toBeVisible();
  await expect(sets(page)).toHaveCount(1);
  // Counting down for over a second also puts the next tap outside the double-tap guard.
  await expect.poll(() => restLeft(page)).toBeLessThan(89);
  const before = await restLeft(page);
  await page.reload();
  await expect(page.getByText('Rest before set 2')).toBeVisible();
  expect(await restLeft(page)).toBeLessThanOrEqual(before);

  await page.getByRole('button', { name: 'Undo last set' }).click();
  await expect(sets(page)).toHaveCount(0);
  await expect(rest(page)).toHaveCount(0);
  expect(await savedRest(page)).toBeNull();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Log set 1/ })).toBeVisible();
  await expect(rest(page)).toHaveCount(0);

  await page.getByRole('button', { name: /^Log set 1/ }).click();
  await expect(rest(page)).toBeVisible();
  await page.getByRole('button', { name: 'Finish early' }).click();
  await expect(open(page)).toHaveCount(0);
  expect(await savedRest(page)).toBeNull();

  // Logged out in another tab: this one stops showing the rest.
  await startOwn(page, 'Front squat', '3');
  await page.getByRole('button', { name: /^Log set 1/ }).click();
  await expect(rest(page)).toBeVisible();
  const other = await context.newPage();
  await logOut(other);
  await other.close();
  await expect(rest(page)).toHaveCount(0);
  expect(await savedRest(page)).toBeNull();

  // Logged out in this tab, and straight back in to the same account.
  await signInWithEmail(page, email);
  await page.goto('/train');
  await page.getByRole('button', { name: /^Repeat set 2/ }).click();
  await expect(page.getByText('Rest before set 3')).toBeVisible();
  await page.goto('/account');
  const button = page.getByRole('button', { name: 'Log out' });
  // The button clears the rest once React runs it.
  await expect.poll(() => button.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps')))).toBe(true);
  await button.click();
  await expect(page).toHaveURL('/');
  expect(await savedRest(page)).toBeNull();
  await signInWithEmail(page, email);
  await page.goto('/train');
  await expect(sets(page)).toHaveCount(2);
  await expect(rest(page)).toHaveCount(0);
});

test('each account has its own workouts, and an old tab cannot write after a log out', async ({ page, context }) => {
  const first = await createUser(['athlete']);
  const second = await createUser(['athlete']);
  await signInWithEmail(page, first.email);
  await page.goto('/train');
  await startOwn(page, 'Front squat');
  await page.getByRole('button', { name: /^Log set 1/ }).click();
  await expect(sets(page)).toHaveCount(1);

  const other = await context.newPage();
  await logOut(other);
  await page.getByRole('button', { name: /^Repeat set 2/ }).click();
  await expect(page.getByText('The account in this browser changed. Nothing was saved. Reload the page.')).toBeVisible();
  await expect(sets(page)).toHaveCount(1);
  await other.close();

  await signInWithEmail(page, second.email);
  await page.goto('/train');
  await expect(page.getByRole('region', { name: 'What fits now' })).toBeVisible();
  await expect(open(page)).toHaveCount(0);
  await expect(past(page)).toHaveCount(0);
  await expect(page.getByText('Front squat')).toHaveCount(0);
  await startOwn(page, 'Deadlift');
  expect(await trainKeys(page)).toEqual([first.id, second.id].map((id) => `fitsphere.train.${id}`).sort());

  await logOut(page);
  await signInWithEmail(page, first.email);
  await page.goto('/train');
  await expect(open(page)).toContainText('Front squat');
  await expect(sets(page)).toHaveCount(1);
  await expect(page.getByText('Deadlift')).toHaveCount(0);
});

/** The log and undo buttons read the time from the tap, so the test sets it: no waiting, and exact on both sides of the half second. */
async function tapClock(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { tapAt: number };
    w.tapAt = 10_000;
    window.addEventListener('click', (e) => Object.defineProperty(e, 'timeStamp', { value: w.tapAt }), true);
  });
  return (ms: number) => page.evaluate((by) => void ((window as unknown as { tapAt: number }).tapAt += by), ms);
}

test('a quick second tap is dropped only when nothing changed', async ({ page }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/train');
  await startOwn(page, 'Front squat', '5');
  const later = await tapClock(page);
  await page.getByRole('button', { name: 'Log set 1: 8 × 40 kg' }).click();
  const repeat = page.getByRole('button', { name: 'Repeat set 2: 8 × 40 kg' });
  await later(499);
  await repeat.click();
  await expect(sets(page)).toHaveText(['8 × 40 kg']);
  await later(1);
  await repeat.click();
  await expect(sets(page)).toHaveText(['8 × 40 kg', '8 × 40 kg']);

  // New numbers are a new set, however quick: typed, or with the + button.
  await page.getByRole('textbox', { name: 'Reps' }).fill('9');
  await later(150);
  await page.getByRole('button', { name: 'Log set 3: 9 × 40 kg' }).click();
  await expect(sets(page)).toHaveCount(3);
  await page.getByRole('button', { name: 'Weight in kg: 2.5 more' }).click();
  await later(150);
  await page.getByRole('button', { name: 'Log set 4: 9 × 42.5 kg' }).click();
  await expect(sets(page)).toHaveText(['8 × 40 kg', '8 × 40 kg', '9 × 40 kg', '9 × 42.5 kg']);
  // And the same numbers again, at once, are still one set.
  await later(150);
  await page.getByRole('button', { name: 'Repeat set 5: 9 × 42.5 kg' }).click();
  await expect(sets(page)).toHaveCount(4);

  // Enter held down repeats by itself. That is one set, however long.
  await later(600);
  await page.getByRole('button', { name: 'Repeat set 5: 9 × 42.5 kg' }).focus();
  await page.keyboard.down('Enter');
  await expect(sets(page)).toHaveCount(5);
  await later(600);
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(sets(page)).toHaveCount(5);
});

test('a bounced Undo takes back one set, and a later one, a new set or a changed account still counts', async ({ page, context }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/train');
  await startOwn(page, 'Front squat', '5');
  const later = await tapClock(page);
  for (let i = 1; i <= 4; i++) {
    await later(600);
    await page.getByRole('button', { name: new RegExp(`^(Log|Repeat) set ${i}:`) }).click();
    await expect(sets(page)).toHaveCount(i);
  }
  const undo = page.getByRole('button', { name: 'Undo last set' });
  await later(600);
  await undo.press('Enter');
  await expect(sets(page)).toHaveCount(3);
  await later(499);
  await undo.press('Enter');
  await expect(sets(page)).toHaveCount(3);
  await later(1);
  await undo.press('Enter');
  await expect(sets(page)).toHaveCount(2);

  // A set logged since is a new thing to undo, however quick.
  await later(150);
  await page.getByRole('button', { name: /^Repeat set 3:/ }).click();
  await expect(sets(page)).toHaveCount(3);
  await later(150);
  await undo.click();
  await expect(sets(page)).toHaveCount(2);

  // Enter held down repeats by itself. That is one press, however long.
  await later(600);
  await undo.focus();
  await page.keyboard.down('Enter');
  await expect(sets(page)).toHaveCount(1);
  await later(600);
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(sets(page)).toHaveCount(1);

  const other = await context.newPage();
  await logOut(other);
  await other.close();
  await later(150);
  await undo.click();
  await expect(page.getByText('The account in this browser changed. Nothing was saved. Reload the page.')).toBeVisible();
  await expect(sets(page)).toHaveCount(1);
});

for (const ms of [150, 499, 500, 720]) {
  test(`a tap ${ms} ms after the last set says the account changed, and saves nothing`, async ({ page, context }) => {
    await signInAs(page, ['athlete']);
    await page.goto('/train');
    await startOwn(page, 'Front squat');
    const later = await tapClock(page);
    await page.getByRole('button', { name: /^Log set 1/ }).click();
    await expect(sets(page)).toHaveCount(1);
    const other = await context.newPage();
    await logOut(other);
    await other.close();
    await later(ms);
    const repeat = page.getByRole('button', { name: /^Repeat set 2/ });
    await repeat.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await repeat.click();
    const warning = page.getByText('The account in this browser changed. Nothing was saved. Reload the page.');
    await expect(warning).toBeVisible();
    // On the screen where the thumb is, not above it: clear of the bars at the top and bottom.
    const reload = page.getByRole('button', { name: 'Reload', exact: true });
    for (const part of [warning, reload])
      expect(
        await part.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [r.top + 4, r.bottom - 4].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
        }),
      ).toBe(true);
    await expect(sets(page)).toHaveCount(1);
    await reload.click();
    await expect(page).toHaveURL(/\/sign-in/);
  });
}

test('a swap is shown before it happens, and can be turned down', async ({ page }) => {
  const athlete = await createUser(['athlete']);
  const { data: bench } = await admin().from('content_items').select('id, title').eq('slug', 'barbell-bench-press').single();
  await signInWithEmail(page, athlete.email);
  await page.goto('/train');
  await page.evaluate(({ id, bench }) => {
    const entry = { id: 'e', title: bench.title, kind: 'sets', plan: { sets: 3, reps: 8, load_kg: 50 }, cue: '', itemId: bench.id, href: null, swappedFrom: null, sets: [], roundsDone: 0 };
    localStorage.setItem(`fitsphere.train.${id}`, JSON.stringify({ v: 1, draft: { id: 'w', title: 'Push day', source: 'reviewed', place: 'full_gym', startedAt: Date.now(), finishedAt: null, entries: [entry] }, history: [] }));
  }, { id: athlete.id, bench: bench! });
  await page.reload();
  const name = page.getByRole('heading', { level: 2 }).first();
  await page.getByText('Swap this exercise').click();
  const options = page.locator('details').filter({ hasText: 'Swap this exercise' });
  const to = (await options.locator('button').first().textContent())!;
  await options.locator('button').first().click();
  const ask = page.getByRole('group', { name: 'Before you swap' });
  await expect(ask).toContainText(`${to} instead of ${bench!.title}`);
  await expect(ask).toContainText('so it is not carried over');
  await expect(name).toHaveText(bench!.title);
  await ask.getByRole('button', { name: `Keep ${bench!.title}` }).click();
  await expect(ask).toHaveCount(0);
  await options.locator('button').first().click();
  await ask.getByRole('button', { name: `Use ${to}` }).click();
  await expect(name).toHaveText(to);
  await expect(name).toBeFocused();
});
