import { expect, test } from '@playwright/test';
import { admin, createUser, signInWithEmail } from './helpers';

// A movement card waiting for review, as the M1 seed makes them: no coach author, no video, cues and faults.
async function card(title: string) {
  const db = admin();
  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const { data: discipline } = await db.from('disciplines').select('id').eq('category_id', 'boxing').eq('slug', 'defence').single();
  const { data: item, error } = await db
    .from('content_items')
    .insert({
      discipline_id: discipline!.id,
      kind: 'skill',
      slug,
      title,
      summary: 'Block a jab with your rear glove.',
      mistakes: 'Reaching for the punch.',
      safety: 'Partners punch slowly.',
      dose: [{ label: 'Blocks', value: '3 rounds x 1 min', note: 'Rest 1 min between rounds.' }],
      status: 'in_review',
    })
    .select('id')
    .single();
  expect(error).toBeNull();
  await db.from('content_steps').insert([1, 2, 3].map((position) => ({ item_id: item!.id, position, body: `Step ${position}.` })));
  await db.from('content_notes').insert([
    { item_id: item!.id, kind: 'cue', position: 1, body: 'Catch it on the glove.' },
    { item_id: item!.id, kind: 'drill', position: 1, title: 'Slow partner jabs', body: 'Catch 10 slow jabs.' },
    { item_id: item!.id, kind: 'easier', position: 1, body: 'Catch a tennis ball.' },
    { item_id: item!.id, kind: 'harder', position: 1, body: 'Catch, then counter.' },
  ]);
  await db.from('content_faults').insert({ item_id: item!.id, position: 1, name: 'Reaching for the punch', looks_like: 'The glove leaves the face.', cue: 'Let it come to you.', fix: 'Keep the glove on your cheek.' });
  return { id: item!.id, slug };
}

test('a reviewer approves a movement card with 3 checks, and the lesson shows its faults', async ({ page }) => {
  const c = await card('Catch block');
  const reviewer = await createUser(['reviewer'], { name: 'Rohan' });
  await signInWithEmail(page, reviewer.email);
  // The queue lists a card even though it has no coach author.
  await page.goto('/review');
  await expect(page.locator(`a[href="/review/${c.id}"]`)).toBeVisible();
  await expect(page.getByRole('listitem').filter({ has: page.locator(`a[href="/review/${c.id}"]`) })).toContainText('by FitSphere');
  await page.locator(`a[href="/review/${c.id}"]`).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Catch block' })).toBeVisible();
  await expect(page.getByText(/by FitSphere/).filter({ visible: true })).toBeVisible();
  // The reviewer sees exactly what athletes will: the cues, the faults with their fix, and the dose.
  await expect(page.getByText('Catch it on the glove.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Reaching for the punch' })).toBeVisible();
  await page.getByRole('heading', { level: 3, name: 'Reaching for the punch' }).click();
  await expect(page.getByText('Keep the glove on your cheek.')).toBeVisible();
  await expect(page.getByText('3 rounds x 1 min')).toBeVisible();

  // No video, so no video checks.
  const checks = page.getByRole('group', { name: 'Your checks' }).getByRole('checkbox');
  await expect(checks).toHaveCount(3);
  const approve = page.getByRole('button', { name: 'Approve and publish' });
  for (let i = 0; i < 3; i++) await checks.nth(i).check();
  await approve.click();
  await expect(page.getByRole('status')).toContainText('Published');

  await page.context().clearCookies();
  await page.goto(`/learn/boxing/${c.slug}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Catch block' })).toBeVisible();
  await expect(page.getByText('Reviewed by FitSphere', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Reviewed by Rohan')).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Reaching for the punch' })).toBeVisible();
  await expect(page.getByText('Catch, then counter.')).toBeVisible();
});
