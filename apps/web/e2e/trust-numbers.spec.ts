import { expect, test } from '@playwright/test';
import { admin, coachWithProgram, createUser, signInWithEmail } from './helpers';

// Numbers and labels that must not mislead (UI review 2026-12-15).
const india = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

test('the athlete sees honest labels: training days, sport-only lifts and an unset sport', async ({ page }) => {
  const db = admin();
  const athlete = await createUser(['athlete'], { name: 'Kabir' });
  const { data: bench } = await db.from('content_items').select('id').eq('slug', 'barbell-bench-press').single();
  expect((await db.from('lift_maxes').insert({ athlete_id: athlete.id, item_id: bench!.id, max_kg: 80, on_date: india() })).error).toBeNull();
  await signInWithEmail(page, athlete.email);

  // A gym lift shows on the gym page, not on boxing and conditioning.
  await page.goto('/progress');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Best lifts, one rep' })).toHaveCount(0);
  await page.goto('/progress/gym');
  await expect(page.getByRole('heading', { name: 'Best lifts, one rep' })).toBeVisible();

  await page.goto('/account');
  await expect(page.getByText('Not selected')).toBeVisible();
});

test('the coach sees a new athlete as new, and an unset limit as not set', async ({ page }) => {
  const db = admin();
  const { coach, programId } = await coachWithProgram(`Plan ${Date.now()}`, { coachName: 'Vikram' });
  const athlete = await createUser(['athlete'], { name: `Neha ${Date.now() % 100000}` });
  expect((await db.from('enrollments').insert({ program_id: programId, athlete_id: athlete.id, start_date: india() })).error).toBeNull();
  await signInWithEmail(page, coach.email);

  await page.goto('/coach');
  await expect(page.getByText('No sessions logged yet').first()).toBeVisible();
  await expect(page.getByText('No log in the last 8 weeks')).toHaveCount(0);

  await page.goto('/coach/clients');
  await expect(page.getByText('Not set')).toBeVisible();
});
