import { expect, test } from '@playwright/test';
import { admin, newPage, signInAs, userIdByEmail } from './helpers';

test('a coach shares a YouTube video with their athletes without a review, and only they see it', async ({ page, browser }) => {
  const coachEmail = await signInAs(page, ['athlete', 'coach'], { name: 'Vikram' });
  const title = `Slip my way ${test.info().project.name} ${Date.now()}`;
  await page.goto('/coach/lessons');
  await page.getByRole('link', { name: 'Add a video', exact: true }).click();

  const save = page.getByRole('button', { name: 'Save for my athletes' });
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('What it trains').selectOption({ label: 'Boxing · Defence' });
  await page.getByLabel('YouTube video link').fill('not a link');
  await expect(page.getByText('This is not a YouTube link.')).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByLabel('YouTube video link').fill('https://youtu.be/dQw4w9WgXcQ');
  await save.click();
  await expect(page.getByText('Saved. Open a program and add it from the drill library.')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Videos for my athletes' }).getByRole('listitem').filter({ hasText: title })).toBeVisible();

  // It goes into a program like any drill.
  const db = admin();
  const coach = await userIdByEmail(coachEmail);
  const { data: item } = await db.from('content_items').select('id, status').eq('author_id', coach).single();
  expect(item!.status).toBe('draft');
  const { data: program } = await db.from('programs').insert({ coach_id: coach, category_id: 'boxing', title: 'Counter punching', weeks: 1 }).select('id').single();
  await db.from('program_versions').insert({ program_id: program!.id, version: 1 });
  await page.goto(`/coach/programs/${program!.id}`);
  await page.getByLabel('Search drills').fill(title);
  await page.getByRole('button', { name: `Add ${title}` }).click();
  await page.getByRole('button', { name: /^Publish/ }).click();
  await expect(page.getByText('Live · v1')).toBeVisible();

  // The athlete in the program opens it from Today and can report it.
  const athlete = await newPage(browser);
  const athleteEmail = await signInAs(athlete, ['athlete'], { name: 'Meera' });
  const india = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await db.from('enrollments').insert({ program_id: program!.id, athlete_id: await userIdByEmail(athleteEmail), start_date: india });
  await athlete.goto('/today');
  await athlete.getByText('See what is in it').click();
  await athlete.getByRole('link', { name: title }).click();
  await expect(athlete.getByText('From your coach, not reviewed by FitSphere')).toBeVisible();
  await expect(athlete.getByRole('button', { name: /Play the video/ })).toBeVisible();
  await athlete.getByText('Report this video').click();
  await athlete.getByLabel('Why are you reporting this?').selectOption('unsafe_advice');
  await athlete.getByRole('button', { name: 'Send report' }).click();
  await expect(athlete.getByText('Your report reached FitSphere')).toBeVisible();

  // Another athlete does not see it, and neither does the public search.
  const stranger = await newPage(browser);
  await signInAs(stranger, ['athlete'], { name: 'Stranger' });
  await stranger.goto(`/videos/${item!.id}`);
  await expect(stranger.getByText(/not found|does not exist|no page/i).first()).toBeVisible();
  await expect(stranger.getByRole('heading', { name: title })).toHaveCount(0);
  await stranger.goto(`/search?q=${encodeURIComponent(title)}`);
  await expect(stranger.getByRole('link', { name: title })).toHaveCount(0);

  // The owner removes it from the report.
  const owner = await newPage(browser);
  await signInAs(owner, ['athlete', 'admin'], { name: 'Owner' });
  await owner.goto('/admin/reports');
  await owner.getByRole('article', { name: 'Report about a video' }).filter({ hasText: title }).getByRole('button', { name: 'Remove the video' }).click();
  await expect(owner.getByText('Video removed. It no longer shows on FitSphere.')).toBeVisible();
  await athlete.goto(`/videos/${item!.id}`);
  await expect(athlete.getByText('This video is not available any more.')).toBeVisible();
});
