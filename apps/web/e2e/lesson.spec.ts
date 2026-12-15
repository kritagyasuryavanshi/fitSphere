import { expect, test } from '@playwright/test';
import { admin } from './helpers';

test.describe('lesson pages', () => {
  test('a boxing card shows steps, cues, faults, drills, safety, the form check, and what comes before and after', async ({ page }) => {
    await page.goto('/learn/boxing');
    await page.getByRole('region', { name: 'Boxing lessons' }).locator('a[href="/learn/boxing/jab"]').click();
    await expect(page.getByRole('heading', { level: 1, name: 'The Jab' })).toBeVisible();
    // The lesson's own photo, with its licence credit beside it.
    await expect(page.getByRole('img', { name: /throws a jab/ })).toBeVisible();
    await expect(page.getByText(/Photo: expertinfantry, CC BY 2\.0/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Step by step' })).toBeVisible();
    await expect(page.getByText('Reviewed by FitSphere', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Key cues' })).toBeVisible();
    await expect(page.getByText('Snap out, snap back.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Common faults' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Rear hand drops' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Drills' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Common mistakes' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Film yourself and check your jab/ })).toHaveAttribute('href', '/form-check?m=jab');
    await expect(page.getByRole('heading', { name: 'Safety' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Guard/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /^The Cross/ })).toBeVisible();
  });

  test('a gym exercise shows its muscles and the rep range per goal', async ({ page }) => {
    await page.goto('/learn/gym/barbell-bench-press');
    await expect(page.getByRole('heading', { level: 1, name: 'Barbell bench press' })).toBeVisible();
    await expect(page.getByRole('img', { name: /Muscles worked: .*Front shoulders/ })).toBeVisible();
    const table = page.getByRole('table');
    await expect(table.getByRole('row', { name: /Build muscle 8-12/ })).toBeVisible();
    await expect(table.getByRole('row')).toHaveCount(4);
    await expect(page.getByRole('link', { name: /^Push-up/ })).toBeVisible();
  });

  test('a draft URL is not found, and a slug under the wrong category is not found', async ({ page }) => {
    const db = admin();
    const { data: discipline } = await db.from('disciplines').select('id').eq('category_id', 'boxing').eq('slug', 'defence').single();
    const slug = `draft-${test.info().project.name}-${Date.now()}`;
    const { error } = await db.from('content_items').insert({ discipline_id: discipline!.id, kind: 'skill', slug, title: 'Secret draft', status: 'draft' });
    expect(error).toBeNull();
    for (const path of [`/learn/boxing/${slug}`, '/learn/gym/jab']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible();
      await expect(page.getByText('Secret draft')).toHaveCount(0);
    }
    await db.from('content_items').delete().eq('slug', slug);
  });

  test('the video loads from youtube-nocookie only after a tap', async ({ page }) => {
    const db = admin();
    // One item per project, so the phone and desktop runs do not race on the same row.
    const slug = test.info().project.name === 'phone' ? 'parry' : 'slip';
    await db.from('content_items').update({ video_id: 'dQw4w9WgXcQ' }).eq('slug', slug);
    try {
      await page.goto(`/learn/${category}/${slug}`);
      await expect(page.locator('iframe')).toHaveCount(0);
      await page.getByRole('button', { name: /Play the video/ }).click();
      await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
    } finally {
      await db.from('content_items').update({ video_id: null }).eq('slug', slug);
    }
  });

  test("a lesson with a clip window loops just the movement, with key positions and do/don't pairs", async ({ page }) => {
    const db = admin();
    // Sample lessons, so no real card's content is touched; one per project so they can run at once.
    const [category, slug] = test.info().project.name === 'phone' ? ['gym', 'cable-fly'] : ['sc', 'battle-rope-intervals'];
    const reset = { video_id: null, video_start: null, video_end: null, positions: [], faults: [] };
    await db
      .from('content_items')
      .update({
        video_id: 'dQw4w9WgXcQ',
        video_start: 42,
        video_end: 48,
        positions: [{ label: 'Load', cue: 'Turn the lead hip in.', at: 43 }, { label: 'Finish', cue: 'Elbow level with the fist.', at: null }],
        faults: [{ wrong: 'Swinging wide.', right: 'Keep the elbow at 90 degrees.' }],
      })
      .eq('slug', slug);
    try {
      await page.goto(`/learn/${category}/${slug}`);
      await expect(page.getByRole('heading', { name: 'Key positions' })).toBeVisible();
      await expect(page.getByText('Turn the lead hip in.')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Do this, not that' })).toBeVisible();
      await expect(page.getByText('Keep the elbow at 90 degrees.')).toBeVisible();
      await expect(page.locator('iframe')).toHaveCount(0);
      await page.getByRole('button', { name: /Play the movement/ }).click();
      const src = await page.locator('iframe').getAttribute('src');
      const url = new URL(src!);
      expect(url.origin).toBe('https://www.youtube-nocookie.com');
      expect(url.searchParams.get('start')).toBe('42');
      expect(url.searchParams.get('end')).toBe('48');
      expect(url.searchParams.get('mute')).toBe('1');
      await expect(page.getByRole('button', { name: 'Slow motion' })).toBeVisible();
      await page.getByRole('button', { name: /^Load/ }).click();
      await expect(page.getByRole('button', { name: /^Load/ })).toHaveAttribute('aria-pressed', 'true');
    } finally {
      await db.from('content_items').update(reset).eq('slug', slug);
    }
  });
});
