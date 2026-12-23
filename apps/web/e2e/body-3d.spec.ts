import { expect, test } from '@playwright/test';

test('tap a muscle on the 3D body, turn it, then open an exercise and come back', async ({ page }) => {
  test.slow(); // software WebGL
  await page.goto('/exercises');
  await page.getByRole('link', { name: /Open the 3D body/ }).click();
  const body = page.getByTestId('body-3d');
  await expect(body).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  await body.scrollIntoViewIfNeeded();
  const box = (await body.boundingBox())!;
  const at = (x: number, y: number) => ({ position: { x: box.width / 2 + x * box.height, y: y * box.height } });

  await body.click(at(0.04, 0.26));
  await expect(page.getByRole('heading', { level: 2, name: 'Mid chest' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chest', exact: true })).toHaveAttribute('aria-pressed', 'true');

  // The upper chest brings incline work, not any chest exercise.
  await body.click(at(0.045, 0.21));
  await expect(page.getByRole('heading', { level: 2, name: 'Upper chest' })).toBeVisible();
  await expect(page.getByRole('listitem').getByRole('link').first()).toContainText('Barbell Incline Bench Press');
  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: 'Upper chest' })).toBeVisible();
  await expect(body).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  await body.scrollIntoViewIfNeeded();

  // The same spot on the other side is a back muscle, so a turn really turned the body.
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await body.click(at(0.04, 0.47));
  await expect(page.getByRole('heading', { level: 2, name: 'Glutes' })).toBeVisible();

  // The lower traps are traps, not the middle back.
  await body.click(at(0.02, 0.27));
  await expect(page.getByRole('heading', { level: 2, name: /^(Mid|Lower) traps$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Traps', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Part of: Traps. Suggested exercises for this muscle.')).toBeVisible();
  await body.click(at(0.04, 0.47));

  // A sideways drag turns the body and picks nothing.
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('heading', { level: 2, name: 'Glutes' })).toBeVisible();

  await page.getByRole('listitem').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/exercises\/(?!body)/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 2, name: 'Glutes' })).toBeVisible();
});

test('hovering a muscle names it before the click', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a finger cannot hover');
  test.slow(); // software WebGL
  await page.goto('/exercises/body');
  const body = page.getByTestId('body-3d');
  await expect(body).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  const box = (await body.boundingBox())!;
  await body.hover({ position: { x: box.width / 2 + 0.07 * box.height, y: 0.58 * box.height } });
  await expect(body.getByText('Quads', { exact: true })).toBeVisible();
  // Hovering picks nothing.
  await expect(page.getByRole('heading', { level: 2, name: 'Quads' })).toHaveCount(0);
});

test('a finger tap names a muscle in gym words, and a deeper layer shows other muscles', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  test.slow(); // software WebGL
  await page.goto('/exercises/body');
  const body = page.getByTestId('body-3d');
  await expect(body).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  const tap = async (x: number, y: number) => {
    await body.scrollIntoViewIfNeeded();
    const box = (await body.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2 + x * box.height, box.y + y * box.height);
  };
  await tap(0.105, 0.23);
  await expect(page.getByText(/Part of: Shoulders\./)).toBeVisible();
  await page.getByRole('button', { name: 'Middle', exact: true }).click();
  // The side delt went with the outer layer, so it is no longer picked.
  await expect(page.getByText('Pick a muscle on the body')).toBeVisible();
  await tap(0.055, 0.27);
  await expect(page.getByRole('heading', { level: 2, name: 'Deep chest' })).toBeVisible();
  await expect(page.getByText(/chest exercises do not aim at it/)).toBeVisible();
  // A small part and its layer come back after a reload.
  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: 'Deep chest' })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'Middle', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // A part outside the main muscles also gets the way down to its exercises.
  await page.getByRole('button', { name: 'Shins', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Shins: see exercises' })).toBeVisible();
});

test('without WebGL the page says so and the buttons still work', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/exercises/body');
  await expect(page.getByText('The 3D body did not load.')).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Biceps' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Biceps' })).toBeVisible();
  // Every part with exercises has a button too.
  await page.getByRole('button', { name: 'Shoulders' }).click();
  await page.getByRole('button', { name: 'Rear delt' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Rear delt' })).toBeVisible();
  await page.getByRole('button', { name: 'Shins' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Shins' })).toBeVisible();
  // So does a link to a small part that only the model shows.
  await page.goto('/exercises/body?part=Throat');
  await expect(page.getByRole('heading', { level: 2, name: 'Throat' })).toBeVisible();
});

test('a button turns the body and peels to a deep muscle', async ({ page }) => {
  test.slow(); // software WebGL
  await page.goto('/exercises/body?muscle=shoulders');
  await expect(page.getByTestId('body-3d')).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'Outer', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Biceps', exact: true }).click();
  await page.getByRole('button', { name: 'Brachialis' }).click();
  const middle = page.getByRole('button', { name: 'Middle', exact: true });
  await expect(middle).toHaveAttribute('aria-pressed', 'true');

  // The middle back lies under the traps. The body turns, so a click on it finds the muscle itself.
  await page.getByRole('button', { name: 'Outer', exact: true }).click();
  await page.getByRole('button', { name: 'Middle back', exact: true }).click();
  await expect(middle).toHaveAttribute('aria-pressed', 'true');
  const body = page.getByTestId('body-3d');
  await body.scrollIntoViewIfNeeded();
  const box = (await body.boundingBox())!;
  await body.click({ position: { x: box.width / 2 + 0.03 * box.height, y: 0.23 * box.height } });
  await expect(page.getByRole('heading', { level: 2, name: 'Rhomboids' })).toBeVisible();
});

test('a link to a layer without its muscle opens the right layer', async ({ page }) => {
  test.slow(); // software WebGL
  await page.goto('/exercises/body?part=Abs&layer=2');
  await expect(page.getByTestId('body-3d')).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'Outer', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { level: 2, name: 'Abs', exact: true })).toBeVisible();
  // The same when the link changes while the body is already open.
  await page.evaluate(() => window.history.pushState(null, '', '?part=Upper+chest&layer=2'));
  await expect(page.getByRole('heading', { level: 2, name: 'Upper chest' })).toBeVisible();
  await expect(page).toHaveURL(/layer=0/);
  await expect(page.getByRole('button', { name: 'Outer', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('coming back keeps the muscle, and offers no layers until the body has loaded again', async ({ page }) => {
  test.slow(); // software WebGL
  await page.goto('/exercises/body?muscle=biceps');
  await expect(page.getByTestId('body-3d')).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  await page.getByRole('listitem').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/exercises\/(?!body)/, { timeout: 30_000 });
  // The model never arrives this time.
  await page.route('**/models/body.glb', () => {});
  await page.goBack();
  await expect(page.getByText('Loading the 3D body…')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Middle', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: 'Biceps' })).toBeVisible();
});

test('says so when the graphics stop, and comes back when they do', async ({ page }) => {
  test.slow(); // software WebGL
  await page.goto('/exercises/body?part=Shins');
  const body = page.getByTestId('body-3d');
  await expect(body).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  const lose = await body.locator('canvas').evaluateHandle((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!);
  await lose.evaluate((x) => x.loseContext());
  await expect(page.getByText('The 3D body stopped.')).toBeVisible();
  await lose.evaluate((x) => x.restoreContext());
  await expect(body).toHaveAttribute('data-state', 'ready');
});

test('without the 3D model the muscle buttons still work', async ({ page }) => {
  await page.route('**/models/body.glb', (r) => r.abort());
  await page.goto('/exercises/body');
  await expect(page.getByText('The 3D body did not load.')).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Biceps' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Biceps' })).toBeVisible();
});
