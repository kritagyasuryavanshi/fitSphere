import { expect, test } from '@playwright/test';
import { admin, coachWithProgram, createUser, signInAs, signInWithEmail } from './helpers';

// Runs on the phone too: the owner runs the business from one.
test('the owner sees totals, work that waits and each coach, and reaches every admin page', async ({ page }) => {
  const name = `Aaron ${Date.now()}`;
  const { programId } = await coachWithProgram('Boxing basics', { coachName: name });
  const applicant = await createUser(['athlete'], { name: 'Dev' });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  expect((await admin().from('enrollments').insert({ program_id: programId, athlete_id: applicant.id, start_date: today })).error).toBeNull();
  expect((await admin().from('session_logs').insert({ program_id: programId, athlete_id: applicant.id, on_date: today, category_id: 'boxing', completed_at: new Date().toISOString() })).error).toBeNull();
  const { error } = await admin().from('coach_applications').insert({ user_id: applicant.id, full_name: 'Dev', category_id: 'boxing', city: 'Pune', years_coaching: 2 });
  expect(error).toBeNull();

  const owner = await createUser(['admin'], { name: 'Asha' });
  await signInWithEmail(page, owner.email);
  await expect(page).toHaveURL('/admin');
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  await expect(page.getByText('People signed up')).toBeVisible();
  const row = page.getByRole('list', { name: 'Coaches' }).getByRole('listitem').filter({ hasText: name });
  // Ten at a time: a used test database holds many coaches.
  const more = page.getByRole('button', { name: /more coaches/ });
  while (!(await row.count()) && (await more.count())) await more.click();
  await expect(row).toContainText('Boxing');
  await expect(row).toContainText('1 athlete, 1 session');
  await expect(page.getByText(/^Hiring is (open|closed during the beta)\.$/)).toBeVisible();
  // Totals only: no athlete is named.
  await expect(page.getByText('Dev', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /coach applications? to decide/ })).toHaveAttribute('href', '/admin/people');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  const nav = page.locator('nav[aria-label="Owner"]:visible').last();
  for (const [label, url] of [['People', '/admin/people'], [/checks/i, '/admin/credentials'], ['Reports', '/admin/reports'], ['Payouts', '/admin/payouts'], ['Overview', '/admin']] as const) {
    await nav.getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(url);
  }
  // The avatar leads to the account page, which leads back, from anywhere on a phone.
  await page.goto('/account');
  await page.getByRole('link', { name: /Owner dashboard/ }).click();
  await expect(page).toHaveURL('/admin');
});

test('a coach cannot open the owner dashboard and is not offered it', async ({ page }) => {
  await signInAs(page, ['coach', 'athlete']);
  await expect(page.getByRole('link', { name: 'Owner' })).toHaveCount(0);
  await page.goto('/account');
  await expect(page.getByRole('link', { name: /Owner dashboard/ })).toHaveCount(0);
  await page.goto('/admin');
  await expect(page).toHaveURL('/not-allowed');
});
