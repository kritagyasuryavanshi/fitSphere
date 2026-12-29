import { expect, test, type Page } from '@playwright/test';
import { admin, coachWithProgram, newPage, signInAs, signInWithEmail, userIdByEmail, type SeedSession } from './helpers';

const yesterday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() - 86_400_000));
const pushUps = (sets: number) => ({ slug: 'push-up', type: 'sets' as const, prescription: { sets, reps: 10 } });
const bench = { slug: 'barbell-bench-press', type: 'sets' as const, prescription: { sets: 3, reps: 8, load_kg: 50 } };

async function open(page: Page, items: SeedSession['items']) {
  const { joinPath } = await coachWithProgram(`Gym ${Date.now()}`, { category: 'gym', coachName: 'Ananya', sessions: [{ day: 1, title: 'Upper A', items }] });
  const email = await signInAs(page, ['athlete'], { name: 'Neha' });
  await page.goto(joinPath);
  await page.getByRole('button', { name: 'Join program' }).click();
  await expect(page.getByText(/You are in/)).toBeVisible();
  await page.goto('/today');
  await page.getByRole('link', { name: 'Start session: Upper A' }).click();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeEnabled();
  return email;
}
const done = (page: Page) => page.getByRole('button', { name: 'Done', exact: true });
const waiting = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('fitsphere.session.')).reduce((n, k) => n + JSON.parse(localStorage.getItem(k)!).unsent.length, 0));
/** Past the guard that takes two quick taps as one. */
const breath = (page: Page) => page.waitForTimeout(500);

async function savedSets(email: string) {
  const { data } = await admin().from('session_logs').select('completed_at, on_date, item_logs(position, set_logs(set_no, reps, load_kg, rpe))').eq('athlete_id', await userIdByEmail(email)).order('on_date', { ascending: false }).limit(1).maybeSingle();
  return (data?.item_logs ?? []).sort((a, b) => a.position - b.position).map((i) => i.set_logs.sort((a, b) => a.set_no - b.set_no).map((s) => `${s.reps}x${s.load_kg ?? 'bw'}@${s.rpe ?? '-'}`));
}

test.describe('Set logger', () => {
  test('one set at a time: done, rest, optional effort, a suggestion to accept, and the finish', async ({ page }) => {
    const { joinPath } = await coachWithProgram(`Muscle Builder ${Date.now()}`, { category: 'gym', coachName: 'Ananya', sessions: [{ day: 1, title: 'Upper A', items: [bench, pushUps(2)] }] });
    await page.clock.install();
    const email = await signInAs(page, ['athlete'], { name: 'Neha' });
    const athlete = await userIdByEmail(email);
    // Last time: 3 x 8 at 50 kg on the bench, every set at the top of the range.
    const db = admin();
    const { data: item } = await db.from('content_items').select('id').eq('slug', 'barbell-bench-press').single();
    const { data: old } = await db.from('session_logs').insert({ athlete_id: athlete, on_date: yesterday(), category_id: 'gym', title: 'Upper A' }).select('id').single();
    const { data: oldItem } = await db.from('item_logs').insert({ log_id: old!.id, position: 1, item_id: item!.id, type: 'sets' }).select('id').single();
    expect((await db.from('set_logs').insert([1, 2, 3].map((n) => ({ item_log_id: oldItem!.id, set_no: n, reps: 8, load_kg: 50, rpe: 8 })))).error).toBeNull();
    await page.goto(joinPath);
    await page.getByRole('button', { name: 'Join program' }).click();
    await expect(page.getByText(/You are in/)).toBeVisible();
    await page.goto('/today');
    await page.getByRole('link', { name: 'Start session: Upper A' }).click();

    const main = page.getByRole('main');
    await expect(page.getByRole('heading', { level: 1, name: 'Barbell bench press' })).toBeVisible();
    await expect(main).toContainText('Set 1 of 3 · exercise 1 of 2');
    await expect(main).toContainText('you did 3 × 8 at 50 kg. Every set hit 8, so today try 52.5 kg. No heavier weight? Do 2 more reps at 50 kg.');
    await done(page).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Rest' })).toBeVisible();
    const rest = page.getByRole('timer');
    await expect(rest).toHaveText(/^1:(30|2\d)$/);
    await page.getByRole('button', { name: 'Add 30 s' }).click();
    await expect(rest).toHaveText(/^(2:00|1:5\d)$/);
    await expect(main).toContainText('Barbell bench press, set 1, 8 × 52.5 kg');
    // Too hard: nothing changes until the athlete says so.
    await page.getByRole('button', { name: /^Too hard/ }).click();
    const offer = page.getByRole('region', { name: 'Suggested change' });
    await expect(offer).toContainText('Change set 2 from 8 × 52.5 kg to 8 × 50 kg?');
    await expect(main).toContainText('Next: Barbell bench press, set 2, 8 × 52.5 kg');
    await offer.getByRole('button', { name: 'Use 8 × 50 kg' }).click();
    await expect(main).toContainText('Next: Barbell bench press, set 2, 8 × 50 kg');
    await page.clock.runFor(121_000);
    await expect(main).toContainText('Set 2 of 3');
    await done(page).click();
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: 'Start set 3' }).click();
    await page.getByRole('button', { name: 'Edit reps or kg' }).click();
    await page.getByRole('button', { name: 'Reps: 1 less' }).click();
    await page.clock.runFor(1000);
    await done(page).click();

    // Push-ups were never logged and the plan has no kg, so the app asks and does not guess.
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: 'Start set 1' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Push-up' })).toBeVisible();
    await page.clock.runFor(1000);
    await done(page).click();
    await expect(main.getByRole('alert')).toHaveText('Enter the kg, or choose Bodyweight.');
    await page.getByRole('button', { name: 'Bodyweight' }).click();
    await page.clock.runFor(1000);
    await done(page).click();
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: 'Start set 2' }).click();
    await page.clock.runFor(1000);
    await done(page).click();
    await expect(page.getByRole('heading', { name: 'Finish the session' })).toBeVisible();
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: 'Finish session' }).click();

    await expect(page.getByRole('heading', { name: 'Workout done.' })).toBeVisible();
    const summary = page.locator('dl[aria-label="Summary"]');
    await expect(summary).toContainText('Exercises logged2 / 2');
    await expect(summary).toContainText('Sets5');
    // 8 x 52.5 + 8 x 50 + 7 x 50.
    await expect(summary).toContainText('Volume1,170 kg');
    // Only the set with an effort of 7 or more: a blank one is not counted as hard.
    await expect(summary).toContainText('Hard sets1');
    expect(await savedSets(email)).toEqual([['8x52.5@10', '8x50@-', '7x50@-'], ['10xbw@-', '10xbw@-']]);
  });

  test('the full log saves, corrects and removes sets, and both views show the same', async ({ page }) => {
    const email = await open(page, [pushUps(2), bench]);
    await page.getByRole('button', { name: 'Full log' }).click();
    const push = page.getByRole('region', { name: 'Push-up' });
    await push.getByRole('button', { name: 'Log set 1' }).click();
    await expect(push.getByRole('alert')).toHaveText('Enter the kg, or choose Bodyweight.');
    await push.getByRole('button', { name: 'Bodyweight' }).click();
    await push.getByLabel('Set 1 reps').fill('9');
    await push.getByLabel(/^Set 1 effort/).selectOption('6');
    await breath(page);
    await push.getByRole('button', { name: 'Log set 1' }).click();
    await expect(push.getByRole('button', { name: /^Set 1 logged, 9 reps, bodyweight/ })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => savedSets(email)).toEqual([['9xbw@6']]);
    // The big button logs the set that is next.
    await breath(page);
    await page.locator('footer').getByRole('button', { name: /^Log set 2/ }).click();
    await expect.poll(() => savedSets(email)).toEqual([['9xbw@6', '10xbw@-']]);
    // A correction, and an effort added later.
    await push.getByLabel('Set 1 reps').fill('11');
    await breath(page);
    await push.getByRole('button', { name: 'Save the change to set 1' }).click();
    await push.getByLabel(/^Set 2 effort/).selectOption('9');
    await expect.poll(() => savedSets(email)).toEqual([['11xbw@6', '10xbw@9']]);
    // Removed, with its numbers still in the boxes.
    await breath(page);
    await push.getByRole('button', { name: /^Set 2 logged/ }).click();
    await expect.poll(() => savedSets(email)).toEqual([['11xbw@6']]);
    await expect(push.getByLabel('Set 2 reps')).toHaveValue('10');
    await page.getByRole('button', { name: 'One set' }).click();
    await expect(page.getByRole('main')).toContainText('Set 2 of 2 · exercise 1 of 2');
    // Any exercise in any order.
    await page.getByRole('button', { name: 'Full log' }).click();
    const bar = page.getByRole('region', { name: 'Barbell bench press' });
    await breath(page);
    await bar.getByRole('button', { name: 'Log set 1' }).click();
    await expect.poll(() => savedSets(email)).toEqual([['11xbw@6'], ['8x50@-']]);
  });

  test('a refused set can be put right with a button and logged at once', async ({ page }) => {
    const email = await open(page, [pushUps(2)]);
    // Three taps a frame apart, well inside the guard's half second.
    await page.evaluate(async () => {
      const tap = async (name: string) => {
        [...document.querySelectorAll('button')].find((b) => b.textContent === name)!.click();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      };
      await tap('Done');
      await tap('Bodyweight');
      await tap('Done');
    });
    await expect(page.getByRole('heading', { level: 1, name: 'Rest' })).toBeVisible();
    await expect.poll(() => savedSets(email)).toEqual([['10xbw@-']]);
  });

  for (const [width, scale] of [[320, 1], [320, 2], [390, 2], [430, 2]] as const) {
    test(`the full log shows the whole weight at ${width} px and ${scale * 100}% text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 675 });
      const email = await open(page, [bench]);
      await page.getByRole('button', { name: 'Full log' }).click();
      const log = page.getByRole('region', { name: 'Barbell bench press' });
      const weight = log.getByLabel('Set 1 weight in kg');
      await weight.fill('122.25');
      // Larger text the way a phone does it: letters grow, boxes in px do not. Run again for what the new layout adds.
      const enlarge = () =>
        page.evaluate((by) => {
          const all = [...document.querySelectorAll<HTMLElement>('main *')].filter((el) => !el.dataset.big && (/^(INPUT|SELECT|BUTTON)$/.test(el.tagName) || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())));
          for (const [el, size] of all.map((el) => [el, parseFloat(getComputedStyle(el).fontSize)] as const)) {
            el.dataset.big = '1';
            el.style.setProperty('font-size', `${size * by}px`, 'important');
          }
        }, scale);
      await enlarge();
      await page.waitForTimeout(100);
      await enlarge();
      await expect.poll(() => weight.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      // Normal text keeps one short line per set.
      if (scale === 1) expect((await log.getByRole('group', { name: 'Set 1', exact: true }).boundingBox())!.height).toBeLessThan(60);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      // No two labels or boxes of the first set run into each other, and every one is big enough to tap.
      const set = log.getByRole('group', { name: 'Set 1', exact: true });
      const clashes = await log.evaluate((el) => {
        const shown = [...el.querySelectorAll('span:not(.sr-only)')].filter((s) => /^(kg|Reps|Effort|Log)$/.test(s.textContent!) && getComputedStyle(s).visibility !== 'hidden');
        const box = (s: Element) => { const r = document.createRange(); r.selectNodeContents(s); return r.getBoundingClientRect(); };
        const all = shown.map((s) => [s.textContent, box(s)] as const);
        return all.flatMap(([a, p], i) => all.slice(i + 1).filter(([, q]) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom).map(([b]) => `${a} on ${b}`));
      });
      expect(clashes).toEqual([]);
      for (const field of [weight, log.getByLabel('Set 1 reps'), log.getByLabel(/^Set 1 effort/), set.getByRole('button', { name: 'Log set 1' })]) {
        const b = (await field.boundingBox())!;
        expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
      }
      await set.getByRole('button', { name: 'Log set 1' }).click();
      await expect.poll(() => savedSets(email)).toEqual([['8x122.25@-']]);
    });
  }

  test('undo and fix from the rest screen, and a double tap is one set', async ({ page }) => {
    const email = await open(page, [bench]);
    await done(page).dblclick();
    await expect(page.getByRole('heading', { level: 1, name: 'Rest' })).toBeVisible();
    await expect.poll(() => savedSets(email)).toEqual([['8x50@-']]);
    await page.getByRole('button', { name: 'Fix set 1' }).click();
    await page.getByRole('textbox', { name: 'Reps' }).fill('6');
    await breath(page);
    await page.getByRole('button', { name: 'Save set 1' }).click();
    // The rest went on under the correction.
    await expect(page.getByRole('heading', { level: 1, name: 'Rest' })).toBeVisible();
    await expect.poll(() => savedSets(email)).toEqual([['6x50@-']]);
    await page.getByRole('button', { name: 'Undo set 1' }).click();
    await expect(page.getByRole('main')).toContainText('Set 1 of 3');
    await expect.poll(() => savedSets(email)).toEqual([]);
    expect(await page.evaluate(() => sessionStorage.getItem('fitsphere.rest.v1'))).toBeNull();
  });

  test('five sets without a connection are kept through closing the page, and saved once each', async ({ page, context }) => {
    test.slow();
    const email = await open(page, [{ ...bench, prescription: { sets: 5, reps: 8, load_kg: 50 } }]);
    const url = page.url();
    await context.setOffline(true);
    for (let n = 1; n <= 5; n++) {
      await done(page).click();
      if (n < 5) {
        await breath(page);
        await page.getByRole('button', { name: `Start set ${n + 1}` }).click();
        await breath(page);
      }
    }
    await expect(page.getByRole('status')).toContainText('5 changes are not sent yet. Kept in this browser.');
    await expect(page.getByText('Not sent yet:')).toBeVisible();
    expect(await savedSets(email)).toEqual([]);
    // No connection, no finish, and it says why.
    await breath(page);
    await page.getByRole('button', { name: 'Finish session' }).click();
    await expect(page.getByText('Some sets are not sent yet, so the session cannot finish.')).toBeVisible();

    await page.close();
    await context.setOffline(false);
    const again = await context.newPage();
    // Any page of the training app would do; Today sends them too.
    await again.goto('/today');
    await expect.poll(() => savedSets(email), { timeout: 20_000 }).toEqual([Array(5).fill('8x50@-')]);
    await expect.poll(() => waiting(again)).toBe(0);
    await again.goto(url);
    await expect(again.getByRole('heading', { name: 'Finish the session' })).toBeVisible();
  });

  test('a lost answer is sent again without a second set', async ({ page }) => {
    const email = await open(page, [bench]);
    // The server saves the set, and the answer never arrives.
    let lost = 0;
    await page.route('**/session/**', async (route) => {
      if (route.request().method() !== 'POST' || lost++) return route.fallback();
      await route.fetch();
      await route.abort();
    });
    await done(page).click();
    await expect.poll(() => savedSets(email)).toEqual([['8x50@-']]);
    await expect(page.getByRole('status')).toContainText('1 change is not sent yet.');
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect.poll(() => waiting(page)).toBe(0);
    expect(await savedSets(email)).toEqual([['8x50@-']]);
  });

  test('a set changed on another phone is never overwritten without asking', async ({ page, browser }) => {
    const email = await open(page, [bench]);
    const other = await newPage(browser);
    await signInWithEmail(other, email);
    await other.goto(page.url());
    await expect(done(other)).toBeEnabled();
    await done(page).click();
    await expect.poll(() => savedSets(email)).toEqual([['8x50@-']]);
    // The other phone still shows set 1 as open.
    await other.getByRole('button', { name: 'Edit reps or kg' }).click();
    await other.getByRole('textbox', { name: 'Reps' }).fill('5');
    await done(other).click();
    const ask = other.getByRole('alert', { name: /set 1 is not saved/ });
    await expect(ask).toContainText('Saved there: 8 × 50 kg. Yours: 5 × 50 kg.');
    expect(await savedSets(email)).toEqual([['8x50@-']]);
    await ask.getByRole('button', { name: 'Keep mine' }).click();
    await expect.poll(() => savedSets(email)).toEqual([['5x50@-']]);
    // And the first phone, now the stale one, cannot undo it either.
    await page.getByRole('button', { name: 'Undo set 1' }).click();
    const back = page.getByRole('alert', { name: /set 1 is not saved/ });
    await expect(back).toContainText('Saved there: 5 × 50 kg. Yours: removed.');
    await back.getByRole('button', { name: 'Use the other one' }).click();
    await expect.poll(() => waiting(page)).toBe(0);
    expect(await savedSets(email)).toEqual([['5x50@-']]);
  });

  test('waiting sets stay with the person who logged them', async ({ page, context }) => {
    const email = await open(page, [bench]);
    await context.setOffline(true);
    await done(page).click();
    await expect.poll(() => waiting(page)).toBe(1);
    await context.clearCookies();
    await context.setOffline(false);
    // Signed out: the workout stays on the screen, and says why the set waits.
    await expect(page.getByRole('status')).toContainText('1 change is not sent: you are signed out.', { timeout: 20_000 });
    await expect(done(page)).toBeVisible();
    const { joinPath } = await coachWithProgram(`Other ${Date.now()}`, { category: 'gym', sessions: [{ day: 1, title: 'Upper A', items: [bench] }] });
    const second = await context.newPage();
    const other = await signInAs(second, ['athlete'], { name: 'Kabir' });
    await second.goto(joinPath);
    await second.goto('/today');
    await expect(page.getByRole('status')).toContainText('another account is signed in here', { timeout: 20_000 });
    expect(await savedSets(other)).toEqual([]);
    expect(await savedSets(email)).toEqual([]);
    expect(await waiting(page)).toBe(1);
  });

  test('less time keeps what is logged and changes nothing before it is accepted', async ({ page }) => {
    await open(page, [bench, pushUps(3)]);
    await done(page).click();
    await breath(page);
    await page.getByRole('button', { name: 'Start set 2' }).click();
    await breath(page);
    await page.getByRole('button', { name: 'Change or end' }).click();
    await page.getByRole('button', { name: 'I have less time' }).click();
    const sheet = page.getByRole('dialog', { name: 'Less time' });
    await sheet.getByRole('button', { name: '10 min' }).click();
    await expect(sheet.getByRole('status')).toHaveText('About 9 min instead of 11.');
    await sheet.getByRole('button', { name: 'Keep it as it is' }).click();
    await expect(page.getByRole('main')).toContainText('Set 2 of 3');
    await breath(page);
    await page.getByRole('button', { name: 'Change or end' }).click();
    await page.getByRole('button', { name: 'I have less time' }).click();
    await sheet.getByRole('button', { name: 'Use the shorter session' }).click();
    await page.getByRole('button', { name: 'Full log' }).click();
    await expect(page.getByRole('region', { name: 'Barbell bench press' }).getByRole('button', { name: /^Set 1 logged/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Push-up' }).getByRole('group', { name: /^Set \d$/ })).toHaveCount(2);
  });

  test('a refresh keeps the rest and typed numbers, and does not bring back a rest that is over', async ({ page }) => {
    test.slow(); // Four reloads.
    const hydrationErrors: string[] = [];
    const note = (text: string) => {
      if (/hydrat|Minified React error #(418|423|425)/i.test(text)) hydrationErrors.push(text);
    };
    page.on('console', (m) => m.type() === 'error' && note(m.text()));
    page.on('pageerror', (e) => note(e.message));
    await open(page, [{ ...bench, prescription: { sets: 4, reps: 8, load_kg: 50 } }]);
    const rest = page.getByRole('timer');
    const left = async () => {
      const [m, s] = (await rest.innerText()).split(':').map(Number);
      return m! * 60 + s!;
    };
    /** Makes the saved rest look this much older, instead of waiting. */
    const age = (ms: number) =>
      page.evaluate((by) => {
        const key = 'fitsphere.rest.v1';
        const saved = JSON.parse(sessionStorage.getItem(key)!);
        sessionStorage.setItem(key, JSON.stringify({ ...saved, at: saved.at - by }));
      }, ms);

    // Typed and not logged.
    await page.getByRole('button', { name: 'Edit reps or kg' }).click();
    await page.getByRole('textbox', { name: 'Reps' }).fill('7');
    await page.reload();
    await expect(page.getByRole('main')).toContainText('7reps');
    await done(page).click();
    await page.getByRole('button', { name: 'Add 30 s' }).click();
    await expect.poll(left).toBeGreaterThan(95);
    // Read first: the page redraws from the saved rest every 200 ms, so a later read may already be 40 s older.
    const before = await left();
    await age(40_000);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Rest' })).toBeVisible();
    // 40 s older, plus the time the reload took. It counts on down.
    const after = await left();
    expect(after).toBeLessThanOrEqual(before - 39);
    expect(after).toBeGreaterThan(before - 40 - 30);
    await expect.poll(left).toBeLessThan(after);

    // Ran out while the page was away.
    await age(200_000);
    await page.reload();
    await expect(done(page)).toBeEnabled();
    await expect(page.getByRole('main')).toContainText('Set 2 of 4');
    await expect(rest).toHaveCount(0);

    // Skipped.
    await done(page).click();
    await breath(page);
    await page.getByRole('button', { name: 'Start set 3' }).click();
    await page.reload();
    await expect(done(page)).toBeEnabled();
    await expect(page.getByRole('main')).toContainText('Set 3 of 4');
    await expect(rest).toHaveCount(0);
    expect(hydrationErrors).toEqual([]);
  });
});
