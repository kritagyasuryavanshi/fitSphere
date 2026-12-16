import { expect, test } from '@playwright/test';

test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop', 'The HTML is the same on a phone.'));

test('robots.txt points to the sitemap and leaves the public coach list open', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text();
  expect(body).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);
  expect(body).toContain('Disallow: /coach/');
  expect(body).not.toMatch(/Disallow: \/coach\s*$/m);
});

test('the sitemap lists reviewed lessons and exercises, not samples', async ({ page, request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml).toContain('/learn/boxing/jab</loc>');
  expect((xml.match(/\/exercises\//g) ?? []).length).toBeGreaterThan(500);
  // The med ball throw is a seeded sample: out of the sitemap, and noindex on its page.
  expect(xml).not.toContain('/learn/sc/med-ball-rotational-throw<');
  await page.goto('/learn/sc/med-ball-rotational-throw');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('a page names its own address, title, description and share picture', async ({ page }) => {
  await page.goto('/learn/boxing?level=beginner');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/learn\/boxing$/);
  await page.goto('/learn/boxing/jab');
  await expect(page).toHaveTitle(/^The Jab: steps and common mistakes/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^The jab is a straight punch/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/learn\/boxing\/jab$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /^The Jab/);
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect((await page.request.get(new URL(image!).pathname)).headers()['content-type']).toBe('image/png');
  const crumbs = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  expect(crumbs['@type']).toBe('BreadcrumbList');
});
