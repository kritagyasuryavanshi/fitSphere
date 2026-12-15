import { expect, test } from '@playwright/test';
import { admin, coachWithProgram, createUser, signInWithEmail } from './helpers';

// A suspended coach loses sight of free-program athletes, and their coach pages still load (no error page).
test('a suspended coach no longer sees free-program athletes, and their pages still load', async ({ page }) => {
  const db = admin();
  const { coach, programId } = await coachWithProgram(`Free plan ${Date.now()}`, { coachName: 'Rakesh' });
  const name = `Meera ${Date.now() % 100000}`;
  const athlete = await createUser(['athlete'], { name });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const { data: enrollment, error } = await db.from('enrollments').insert({ program_id: programId, athlete_id: athlete.id, start_date: today, status: 'active' }).select('id').single();
  expect(error).toBeNull();
  const { data: version } = await db.rpc('current_coach_agreement');
  expect((await db.from('coach_profiles').insert({ coach_id: coach.id, headline: 'Boxing', status: 'live', agreement_version: version })).error).toBeNull();

  await signInWithEmail(page, coach.email);
  await page.goto(`/coach/programs/${programId}/invite`);
  await expect(page.getByRole('link', { name: `Remove ${name}` })).toBeVisible();

  // Suspended: same pages, no athlete, no error page.
  expect((await db.from('coach_profiles').update({ status: 'suspended' }).eq('coach_id', coach.id)).error).toBeNull();
  for (const path of ['/coach', `/coach/programs/${programId}/invite`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Take a breather')).toHaveCount(0);
    await expect(page.getByText(name)).toHaveCount(0);
  }
  // Streamed pages answer 200, so check the not-found page itself.
  await page.goto(`/coach/athletes/${enrollment!.id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found.' })).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);

  // The free enrollment stays, so lifting the suspension gives the access back.
  expect((await db.from('coach_profiles').update({ status: 'live' }).eq('coach_id', coach.id)).error).toBeNull();
  await page.goto(`/coach/programs/${programId}/invite`);
  await expect(page.getByRole('link', { name: `Remove ${name}` })).toBeVisible();
});
