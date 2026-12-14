import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { admin, newPage, signInAs, userIdByEmail } from './helpers';

// clip.mp4 is small H.264 with a place saved in it, like a phone's; big.mp4 is 1080 x 1920, so it must be made smaller.
const clip = join(__dirname, 'fixtures', 'clip.mp4');
const big = join(__dirname, 'fixtures', 'big.mp4');

// A file picked before the page is interactive is lost; a person cannot do that, because the button waits too.
const ready = (page: Page) => expect(page.getByRole('button', { name: 'Add a video' })).toBeEnabled();

test('a coach uploads a video for their athletes, uses it in a program, and only they can watch it', async ({ page, browser }) => {
  const coachEmail = await signInAs(page, ['athlete', 'coach'], { name: 'Vikram' });
  const title = `Slip my way ${test.info().project.name}`;
  await page.goto('/coach/lessons');
  await page.getByRole('link', { name: 'Add a video', exact: true }).click();

  const save = page.getByRole('button', { name: 'Save for my athletes' });
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('What it trains').selectOption({ label: 'Boxing · Defence' });
  await expect(save).toBeDisabled();
  await ready(page);
  await page.getByLabel('Choose a video').setInputFiles({ name: 'notes.mp4', mimeType: 'video/mp4', buffer: Buffer.from('not a video') });
  await expect(page.getByText('We could not read this as a video.')).toBeVisible();
  await page.getByLabel('Choose a video').setInputFiles(clip);
  await expect(page.getByText('Video uploaded.')).toBeVisible();
  await save.click();
  await expect(page.getByText('Saved. Open a program and add it from the drill library.')).toBeVisible();
  const mine = page.getByRole('list', { name: 'Videos for my athletes' }).getByRole('listitem').filter({ hasText: title });
  await expect(mine).toBeVisible();

  // The stored file plays, and the place the phone saved is gone.
  const db = admin();
  const coach = await userIdByEmail(coachEmail);
  const { data: item } = await db.from('content_items').select('id, upload_id, status').eq('author_id', coach).single();
  expect(item!.status).toBe('draft');
  expect(readFileSync(clip).includes('+12.9716')).toBe(true);
  const own = await page.request.get(`/api/videos/${item!.id}`);
  expect(own.status()).toBe(200);
  expect(own.headers()['content-type']).toBe('video/mp4');
  const stored = await own.body();
  expect(stored.includes('ftyp')).toBe(true);
  expect(stored.includes('+12.9716')).toBe(false);

  // It goes into a program like any drill.
  await page.goto('/coach/programs');
  const { data: program } = await db.from('programs').insert({ coach_id: coach, category_id: 'boxing', title: `Plan ${title}`, weeks: 1 }).select('id').single();
  await db.from('program_versions').insert({ program_id: program!.id, version: 1 });
  await page.goto(`/coach/programs/${program!.id}`);
  await page.getByLabel('Search drills').fill(title);
  await page.getByRole('button', { name: `Add ${title}` }).click();
  await page.getByRole('button', { name: /^Publish/ }).click();
  await expect(page.getByText('Live · v1')).toBeVisible();

  // The athlete in the program watches it and can report it.
  const athlete = await newPage(browser);
  const athleteEmail = await signInAs(athlete, ['athlete'], { name: 'Meera' });
  expect((await athlete.request.get(`/api/videos/${item!.id}`)).status()).toBe(404);
  await db.from('enrollments').insert({ program_id: program!.id, athlete_id: await userIdByEmail(athleteEmail), start_date: new Date().toISOString().slice(0, 10) });
  await athlete.goto(`/videos/${item!.id}`);
  await expect(athlete.getByText('From your coach, not reviewed by FitSphere')).toBeVisible();
  const player = athlete.getByLabel(`${title} video`);
  await expect.poll(() => player.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  await athlete.getByText('Report this video').click();
  await athlete.getByLabel('Why are you reporting this?').selectOption('unsafe_advice');
  await athlete.getByRole('button', { name: 'Send report' }).click();
  await expect(athlete.getByText('Your report reached FitSphere')).toBeVisible();

  // Nobody else.
  const guest = await newPage(browser);
  expect((await guest.request.get(`/api/videos/${item!.id}`)).status()).toBe(404);
  await signInAs(guest, ['athlete'], { name: 'Stranger' });
  expect((await guest.request.get(`/api/videos/${item!.id}`)).status()).toBe(404);
  await guest.goto(`/videos/${item!.id}`);
  await expect(guest.getByText(title)).toHaveCount(0);

  // After leaving, the athlete no longer watches it.
  await db.from('enrollments').update({ status: 'left' }).eq('program_id', program!.id);
  expect((await athlete.request.get(`/api/videos/${item!.id}`)).status()).toBe(404);
  await db.from('enrollments').update({ status: 'active' }).eq('program_id', program!.id);

  // The owner removes it from the report; the daily job then deletes the file.
  const owner = await newPage(browser);
  await signInAs(owner, ['athlete', 'admin'], { name: 'Owner' });
  await owner.goto('/admin/reports');
  const report = owner.getByRole('article', { name: 'Report about a video' }).filter({ hasText: title });
  await report.getByRole('button', { name: 'Remove the video' }).click();
  await expect(owner.getByText('Video removed. Nobody can open it now.')).toBeVisible();
  expect((await athlete.request.get(`/api/videos/${item!.id}`)).status()).toBe(404);
  await athlete.goto(`/videos/${item!.id}`);
  await expect(athlete.getByText('This video is not available any more.')).toBeVisible();

  const files = async () => (await db.storage.from('coach-videos-test').list('', { search: item!.upload_id! })).data?.length;
  expect(await files()).toBe(1);
  await db.from('uploaded_videos').update({ created_at: new Date(Date.now() - 2 * 86_400_000).toISOString() }).eq('id', item!.upload_id!);
  expect((await owner.request.get('/api/cron/check-videos', { headers: { authorization: 'Bearer e2e-cron-secret' } })).status()).toBe(200);
  expect(await files()).toBe(0);
});

test('a large phone video is made smaller, and works in a lesson for everyone', async ({ page }) => {
  const email = await signInAs(page, ['athlete', 'coach'], { name: 'Vikram' });
  await page.goto('/coach/lessons/new');
  await page.getByLabel('Lesson title').fill('Uploaded lesson');
  await ready(page);
  await page.getByLabel('Choose a video').setInputFiles(big);
  await expect(page.getByText('Video uploaded.')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Video added')).toBeVisible();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Draft saved')).toBeVisible();
  // Next keeps the page before this one mounted but hidden; a reload drops it.
  await page.reload();
  const player = page.getByLabel('Your video');
  await expect.poll(() => player.evaluate((v: HTMLVideoElement) => `${v.videoWidth}x${v.videoHeight}`)).toBe('720x1280');

  // A change to a YouTube link takes the upload away.
  await expect(page.getByRole('button', { name: 'Change the video' })).toBeEnabled();
  await page.getByRole('button', { name: 'Remove the video' }).click();
  await page.getByLabel('Or a YouTube video link').fill('https://youtu.be/dQw4w9WgXcQ');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByLabel('Or a YouTube video link')).toHaveValue('https://youtu.be/dQw4w9WgXcQ');
  const coach = await userIdByEmail(email);
  const saved = async () => (await admin().from('content_items').select('video_id, upload_id').eq('author_id', coach).single()).data;
  await expect.poll(saved).toEqual({ video_id: 'dQw4w9WgXcQ', upload_id: null });
});

test('the upload link takes only the size and type it was signed for', async ({ page, request }) => {
  await signInAs(page, ['athlete', 'coach'], { name: 'Vikram' });
  await page.goto('/coach/lessons/video');
  let url = '';
  page.on('request', (r) => {
    if (r.method() === 'PUT') url = r.url();
  });
  await ready(page);
  await page.getByLabel('Choose a video').setInputFiles(clip);
  await expect(page.getByText('Video uploaded.')).toBeVisible();
  const refused = await request.put(url, { headers: { 'content-type': 'video/mp4' }, data: Buffer.alloc(5_000_000) });
  expect(refused.status()).toBe(403);
});
