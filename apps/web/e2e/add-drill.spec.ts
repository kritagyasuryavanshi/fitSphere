import { expect, test } from '@playwright/test';
import { coachWithProgram, signInWithEmail } from './helpers';

// The owner's phone, 2026-12-15: with no session in the week every Add was greyed out, and the reason was off screen.
test('a drill can be added to a week with no session, and to a week opened later', async ({ page }) => {
  const { coach, programId } = await coachWithProgram(`Add drill ${Date.now()}`, { published: false });
  await signInWithEmail(page, coach.email);
  await page.goto(`/coach/programs/${programId}`);
  const add = page.getByRole('button', { name: 'Add Footwork basics' });
  await add.click();
  const day1 = page.getByRole('list', { name: 'Drills in Day 1' });
  await expect(day1.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText('Footwork basics added to Day 1, week 1.')).toBeInViewport();
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/add-${test.info().project.name}.png` });
  // The second one joins the same session.
  await add.click();
  await expect(day1.getByRole('listitem')).toHaveCount(2);

  // Week 2 gets its own session; back in week 1, Add finds week 1's session again.
  await page.getByRole('button', { name: 'Week 2', exact: true }).click();
  await add.click();
  await expect(day1.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Week 1', exact: true }).click();
  await add.click();
  await expect(day1.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('region', { name: /^Session \d/ })).toHaveCount(1);
});
