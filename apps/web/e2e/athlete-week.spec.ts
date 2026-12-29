import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { admin, coachWithProgram, createUser, signInWithEmail } from './helpers';

const india = (offsetDays = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + offsetDays * 86_400_000));

test('after a missed day, Today offers that one session and says there is nothing to make up', async ({ page }) => {
  const { programId } = await coachWithProgram(`Comeback ${Date.now()}`, {
    sessions: [{ day: 1, title: 'Rope work', items: [{ slug: 'skipping', type: 'time', prescription: { seconds: 300 } }] }],
  });
  const athlete = await createUser(['athlete'], { name: 'Kabir' });
  expect((await admin().from('enrollments').insert({ athlete_id: athlete.id, program_id: programId, start_date: india(-1) })).error).toBeNull();
  await signInWithEmail(page, athlete.email);
  await page.goto('/today');
  const back = page.getByRole('region', { name: 'Pick up where you left off' });
  await expect(back).toContainText('You do not need to make up for it.');
  await expect(back.getByRole('link', { name: 'Do it now: Rope work' })).toHaveAttribute('href', new RegExp(`/session/.+date=${india(-1)}$`));
});

test('the story card is made on the device and names nobody', async ({ page }) => {
  const title = `Secret Camp ${Date.now()}`;
  const { programId } = await coachWithProgram(title, { sessions: [{ day: 1, title: 'With Vikram', items: [] }] });
  const athlete = await createUser(['athlete'], { name: 'Kabir' });
  const db = admin();
  expect((await db.from('enrollments').insert({ athlete_id: athlete.id, program_id: programId, start_date: india() })).error).toBeNull();
  expect((await db.from('session_logs').insert({ athlete_id: athlete.id, program_id: programId, category_id: 'boxing', title: 'With Vikram', on_date: india(), completed_at: new Date().toISOString() })).error).toBeNull();
  await signInWithEmail(page, athlete.email);
  await page.goto('/today');
  await page.getByText('Make a story card', { exact: true }).click();
  const words = page.getByText('Everything on the picture:').locator('..');
  await expect(words).toContainText('Boxing');
  for (const secret of ['Kabir', 'Vikram', title]) await expect(words).not.toContainText(secret);

  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') sent.push(r.url());
  });
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download story card' }).click()]);
  expect(download.suggestedFilename()).toBe('fitsphere-story.png');
  // The PNG signature: a real picture was saved.
  expect((await readFile(await download.path())).subarray(1, 4).toString()).toBe('PNG');
  expect(sent).toEqual([]);
});

test('workouts from Train show on Today and Progress as this browser only, for their own account', async ({ page }) => {
  const athlete = await createUser(['athlete'], { name: 'Kabir' });
  await signInWithEmail(page, athlete.email);
  await page.goto('/today');
  await page.evaluate((id) => {
    const entry = { id: 'e', title: 'Bench', kind: 'sets', plan: { sets: 1, reps: 8, load_kg: null }, cue: '', itemId: null, href: null, swappedFrom: null, sets: [{ id: 's', reps: 8, loadKg: null }], roundsDone: 0 };
    const workout = { id: 'w', title: 'My push day', source: 'own', place: null, startedAt: Date.now(), finishedAt: Date.now(), entries: [entry] };
    localStorage.setItem(`fitsphere.train.${id}`, JSON.stringify({ v: 1, draft: null, history: [workout] }));
    localStorage.setItem('fitsphere.train.someone-else', JSON.stringify({ v: 1, draft: null, history: [{ ...workout, title: 'Not mine' }] }));
  }, athlete.id);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Workout now' })).toContainText('1 workout this week, saved only in this browser.');
  await page.goto('/progress');
  const saved = page.getByRole('region', { name: 'Saved in this browser' });
  await expect(saved).toContainText('My push day');
  await expect(saved).toContainText('not in the numbers and records on this page');
  await expect(page.getByText('Not mine')).toHaveCount(0);
});

test('an athlete who does both boxing and S&C can see one sport at a time', async ({ page }) => {
  const athlete = await createUser(['athlete']);
  expect((await admin().from('athlete_prefs').insert([{ user_id: athlete.id, category_id: 'boxing' }, { user_id: athlete.id, category_id: 'sc' }])).error).toBeNull();
  await signInWithEmail(page, athlete.email);
  await page.goto('/progress');
  await page.getByRole('navigation', { name: 'Sport' }).getByRole('link', { name: 'S&C only' }).click();
  await expect(page).toHaveURL(/sport=sc$/);
  await expect(page.getByText('Records here compare S&C sessions only.')).toBeVisible();
});

test('someone with two roles finds the other side on their account page', async ({ page }) => {
  const both = await createUser(['athlete', 'coach']);
  await signInWithEmail(page, both.email);
  await page.goto('/account');
  const things = page.getByRole('navigation', { name: 'Your other pages' });
  await expect(things.getByRole('link', { name: /Coach tools/ })).toHaveAttribute('href', '/coach');
  await expect(things.getByRole('link', { name: /Your training/ })).toHaveAttribute('href', '/today');
  await expect(page.getByRole('navigation', { name: 'Training', exact: true }).getByRole('link', { name: /Form check/ })).toHaveAttribute('href', '/form-check');
});
