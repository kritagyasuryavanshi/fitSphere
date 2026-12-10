import { expect, test } from '@playwright/test';

// New-user path M4 (docs/plans/new-user-path.md, section 4): nutrition guides and on-device calculators.
test('the nutrition hub lists the guides and calculators, with the medical note and no calorie targets', async ({ page }) => {
  await page.goto('/nutrition');
  await expect(page.getByRole('note')).toContainText('Not medical advice');
  for (const g of ['Protein for training', 'Water and hydration', 'Eating around training', 'Building a plate']) await expect(page.getByRole('link', { name: new RegExp(g) })).toBeVisible();
  for (const path of ['/nutrition', '/nutrition/protein', '/nutrition/water', '/learn/sc/building-a-plate']) {
    await page.goto(path);
    // The disclaimer says "no calorie targets"; what must never appear is a calorie number.
    await expect(page.locator('body')).not.toContainText(/kcal|\d\s*calories/i);
  }
});

test('a guide opens on the lesson page', async ({ page }) => {
  await page.goto('/nutrition');
  await page.getByRole('link', { name: /Protein for training/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Protein for training' })).toBeVisible();
  await expect(page.locator('body')).toContainText('1.4 to 2.0 g per kg');
});

test('the protein calculator gives a range and refuses an odd weight', async ({ page }) => {
  await page.goto('/nutrition/protein');
  const weight = page.getByLabel('Body weight (kg)');
  await weight.fill('70');
  const out = page.getByRole('definition').first();
  await expect(page.getByLabel('Your protein range')).toContainText('100 to 140 g');
  await expect(page.getByLabel('Your protein range')).toContainText('About 30 g, over 3 to 4 meals');
  await weight.fill('20');
  await expect(page.getByText('Enter a body weight between 35 and 200 kg.')).toBeVisible();
  await expect(out).toBeHidden();
});

test('the water calculator plans the day, warns at 2% and refuses at 5%', async ({ page }) => {
  await page.goto('/nutrition/water');
  await page.getByLabel('Women').check({ force: true });
  await page.getByLabel('Body weight (kg)').fill('50');
  const plan = page.getByLabel('Your water plan');
  await expect(plan).toContainText('About 2 L');
  await expect(plan).toContainText('250 to 350 ml');
  await page.getByLabel('Before training (kg)').fill('50');
  await page.getByLabel('After training (kg)').fill('49');
  await expect(plan).toContainText('1.25 to 1.5 L, spread over at least 2 hours');
  await expect(page.getByText(/You lost 2% of your weight/)).toBeVisible();
  await page.getByLabel('After training (kg)').fill('47.5');
  await expect(page.getByText(/get medical help/)).toBeVisible();
  await expect(plan).toBeHidden();
});

test('guides live under Nutrition and diet, not in the S&C exercise grid', async ({ page }) => {
  await page.goto('/learn/sc');
  const tiles = page.getByRole('region', { name: 'Strength & Conditioning exercises' });
  await expect(tiles.getByRole('link', { name: /Barbell deadlift/ })).toBeVisible();
  await expect(tiles.getByRole('link', { name: /Protein for training/ })).toHaveCount(0);
  await expect(page.getByText('Main muscle')).toBeVisible();

  await page.goto('/learn/sc/protein-for-training');
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Nutrition and diet' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nutrition for boxing and gym training.' })).toBeVisible();
});
