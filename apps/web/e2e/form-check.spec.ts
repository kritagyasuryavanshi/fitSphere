import { expect, type Page, test } from '@playwright/test';
import { signInAs } from './helpers';

// The AI form check runs MediaPipe in the browser; its rules are unit tested in lib/form-check.test.ts.
// CI does not download the 6 MB model, so this checks the page and the links into it.
test('an exercise page links to the form check for its movement', async ({ page }) => {
  await page.goto('/exercises/goblet-squat');
  await page.getByRole('link', { name: /check your squat/ }).click();
  await expect(page).toHaveURL(/\/form-check\?m=squat$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Form check' })).toBeVisible();
  await expect(page.getByText('AI check, not a coach')).toBeVisible();
  await expect(page.getByText('Nothing is uploaded or saved')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Squat' })).toBeChecked();
  await expect(page.getByText('Side on to the camera')).toBeVisible();
  await expect(page.getByText('Choose a video')).toBeVisible();
});

test('the header opens the form check; the jab is picked, and the check waits for a video', async ({ page }, testInfo) => {
  // The header holds the link on desktop; a phone reaches it through the menu.
  await page.goto(testInfo.project.name === 'phone' ? '/menu' : '/');
  await page.getByRole('navigation', { name: testInfo.project.name === 'phone' ? 'Menu' : 'Main' }).getByRole('link', { name: 'Form check' }).click();
  await page.getByText('Jab', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Jab' })).toBeChecked();
  await expect(page.getByRole('button', { name: /Check my form/ })).toHaveCount(0);
});

test('the setup cues follow the picked movement', async ({ page }) => {
  await page.goto('/form-check?m=squat');
  await expect(page.getByRole('list', { name: 'Setup for squat' })).toContainText('Stand tall before the first rep');
  await page.getByText('Jab', { exact: true }).click();
  await expect(page.getByRole('list', { name: 'Setup for jab' })).toContainText('Start in your guard');
  await expect(page.getByRole('list', { name: 'Setup for squat' })).toHaveCount(0);
});

test('movements waiting for calibration show to admins only', async ({ page, browser }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/form-check');
  await expect(page.getByRole('radio', { name: 'Squat' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Romanian deadlift/ })).toHaveCount(0);

  const admin = await (await browser.newContext()).newPage();
  await signInAs(admin, ['admin']);
  await admin.goto('/form-check?m=romanian-deadlift');
  await expect(admin.getByRole('radio', { name: /Romanian deadlift/ })).toBeChecked();
  await expect(admin.getByText('Not calibrated').first()).toBeVisible();
});

test('admins get a filming guide for every movement waiting for calibration; athletes do not', async ({ page, browser }) => {
  await signInAs(page, ['athlete']);
  await page.goto('/form-check/calibrate');
  await expect(page).toHaveURL('/not-allowed');

  const admin = await (await browser.newContext()).newPage();
  await signInAs(admin, ['admin']);
  await admin.goto('/form-check/calibrate');
  await expect(admin.getByRole('heading', { level: 1, name: 'Calibrate the form check' })).toBeVisible();
  const guide = admin.getByRole('list', { name: 'Movements to calibrate' });
  await expect(guide.getByRole('heading', { level: 2 })).toHaveCount(9);
  await guide.getByRole('link', { name: 'Open the Romanian deadlift check' }).click();
  await expect(admin).toHaveURL(/\/form-check\?m=romanian-deadlift$/);
});

test('live counting swaps the video picker for the camera counter', async ({ page }) => {
  // CI has no camera or pose model, so this checks the page around the counter; the counting rules are unit tested.
  await page.goto('/form-check?m=squat');
  await page.getByText('Count live with the camera').click();
  await expect(page.getByRole('radio', { name: 'Count live with the camera' })).toBeChecked();
  await expect(page.getByRole('heading', { level: 2, name: 'Count live' })).toBeVisible();
  await expect(page.getByText('Choose a video')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start counting' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Say the count out loud' })).toBeChecked();
  await page.getByText('Use a video').click();
  await expect(page.getByText('Choose a video')).toBeVisible();
});

/**
 * A camera made from a canvas. late: it arrives only when the test calls window.giveCamera, like a slow permission answer.
 * Playwright's WebKit on Windows has no canvas.captureStream. There the stream is a stand-in, and a video given it reports the
 * same picture size and plays at once. Every other video keeps the browser's own behaviour.
 */
async function fakeCamera(page: Page, late = false) {
  await page.addInitScript((late) => {
    const streams: MediaStream[] = [];
    const canCapture = typeof HTMLCanvasElement.prototype.captureStream === 'function';
    const standIns = new WeakSet<object>();
    if (!canCapture) {
      const showing = new WeakMap<HTMLMediaElement, MediaStream>();
      const media = HTMLMediaElement.prototype;
      const source = Object.getOwnPropertyDescriptor(media, 'srcObject');
      Object.defineProperty(media, 'srcObject', {
        configurable: true,
        get(this: HTMLMediaElement) {
          return showing.get(this) ?? source?.get?.call(this) ?? null;
        },
        set(this: HTMLMediaElement, s: MediaStream | null) {
          showing.delete(this);
          if (s && standIns.has(s)) showing.set(this, s);
          else source?.set?.call(this, s);
        },
      });
      const play = media.play;
      media.play = function (this: HTMLMediaElement) {
        return showing.has(this) ? Promise.resolve() : play.call(this);
      };
      for (const [key, size] of [['videoWidth', 360], ['videoHeight', 640]] as const) {
        const own = Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype, key);
        Object.defineProperty(HTMLVideoElement.prototype, key, {
          configurable: true,
          get(this: HTMLVideoElement) {
            return showing.has(this) ? size : (own?.get?.call(this) ?? 0);
          },
        });
      }
    }
    const makeStandIn = () => {
      // As in a real track, stop() ends it without firing 'ended'.
      const track = Object.assign(new EventTarget(), {
        kind: 'video',
        readyState: 'live',
        stop() {
          this.readyState = 'ended';
        },
        getSettings: () => ({ width: 360, height: 640 }),
      });
      const stream = { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream;
      standIns.add(stream);
      streams.push(stream);
      return stream;
    };
    const make = () => {
      if (!canCapture) return makeStandIn();
      const c = Object.assign(document.createElement('canvas'), { width: 360, height: 640 });
      const ctx = c.getContext('2d')!;
      let n = 0;
      setInterval(() => {
        ctx.fillStyle = n++ % 2 ? '#456' : '#457';
        ctx.fillRect(0, 0, 360, 640);
      }, 50);
      const stream = c.captureStream(20);
      streams.push(stream);
      return stream;
    };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => new Promise((resolve) => (late ? Object.assign(window, { giveCamera: () => resolve(make()) }) : resolve(make()))) },
    });
    Object.assign(window, { cameraStates: () => streams.flatMap((s) => s.getTracks().map((t) => t.readyState)) });
  }, late);
}
const cameraStates = (page: Page) => page.evaluate(() => (window as unknown as { cameraStates: () => string[] }).cameraStates());
const POSE_FILES = /tasks-vision@|mediapipe-models/;

test('the live camera fills the screen with the same video, uncropped, and Stop turns it off', async ({ page }) => {
  await fakeCamera(page);
  // The pose model never arrives, so the check stays at its first step.
  await page.route(POSE_FILES, () => {});
  await page.goto('/form-check?m=squat');
  await page.getByText('Count live with the camera').click();
  await page.locator('video').evaluate((v) => v.setAttribute('data-same', 'yes'));
  const startButton = page.getByRole('button', { name: 'Start counting' });
  await startButton.click();

  const live = page.getByRole('dialog', { name: 'Live squat check' });
  await expect(live).toBeVisible();
  await expect.poll(() => cameraStates(page)).toEqual(['live']);
  const size = page.viewportSize()!;
  expect(await live.boundingBox()).toEqual({ x: 0, y: 0, ...size });
  const video = live.locator('video[data-same=yes]');
  await expect(video).toHaveCSS('object-fit', 'contain');
  await expect(video).toHaveAttribute('aria-label', 'Your camera');
  // The picture itself takes the whole screen; the controls float over it.
  const box = (await video.boundingBox())!;
  for (const [key, want] of Object.entries({ x: 0, y: 0, ...size })) expect(box[key as keyof typeof box], `video ${key}`).toBeCloseTo(want, 1);
  // The skeleton shares the picture's pixel size and box, so both letterbox alike.
  await expect.poll(() => live.locator('canvas').evaluate((c: HTMLCanvasElement) => [c.width, c.height])).toEqual([360, 640]);
  expect(await live.locator('canvas').boundingBox()).toEqual(await video.boundingBox());
  await expect(live.getByRole('status')).toContainText('Getting the camera');
  // The buttons show one short word each but keep their full names.
  for (const [name, label] of [['Stop camera', 'Stop'], ['Flip camera', 'Flip']] as const) {
    const button = live.getByRole('button', { name, exact: true });
    await expect(button).toHaveText(label);
    await expect(button).toBeInViewport({ ratio: 1 });
  }
  // The page behind is out of reach.
  expect(await page.locator('main h1').evaluate((h) => !!h.closest('[inert]'))).toBe(true);

  await live.getByRole('button', { name: 'Stop camera' }).click();
  await expect(live).toHaveCount(0);
  expect(await cameraStates(page)).toEqual(['ended']);
  await expect(startButton).toBeFocused();
  await expect(page.getByRole('heading', { level: 1, name: 'Form check' })).toBeVisible();

  // Escape works like Stop.
  await startButton.click();
  await expect.poll(() => cameraStates(page)).toEqual(['ended', 'live']);
  await page.keyboard.press('Escape');
  await expect(live).toHaveCount(0);
  expect(await cameraStates(page)).toEqual(['ended', 'ended']);
});

test('the live camera turns off when the checker cannot load', async ({ page }) => {
  await fakeCamera(page);
  await page.route(POSE_FILES, (r) => r.abort());
  await page.goto('/form-check?m=squat');
  await page.getByText('Count live with the camera').click();
  await page.getByRole('button', { name: 'Start counting' }).click();
  await expect(page.getByText(/The checker could not start/)).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await cameraStates(page)).toEqual(['ended']);
});

test('a camera allowed only after Stop is turned off at once', async ({ page }) => {
  await fakeCamera(page, true);
  await page.goto('/form-check?m=squat');
  await page.getByText('Count live with the camera').click();
  await page.getByRole('button', { name: 'Start counting' }).click();
  await page.getByRole('button', { name: 'Stop camera' }).click();
  await page.evaluate(() => (window as unknown as { giveCamera: () => void }).giveCamera());
  await expect.poll(() => cameraStates(page)).toEqual(['ended']);
  await expect(page.getByRole('button', { name: 'Start counting' })).toBeVisible();
});

test('recorded checks keep the phone diagnostics opt-in', async ({ page }) => {
  for (const mode of ['', '?trial=3', '?trial=rom']) {
    const testMode=mode==='?trial=3';
    await page.goto('/form-check'+mode);
    await expect(page.locator('#form-video')).toBeEnabled();
    await page.locator('#form-video').setInputFiles({ name:'sample.mp4', mimeType:'video/mp4', buffer:Buffer.from('local UI fixture') });
    await expect(page.getByRole('button',{name:'Check my form',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Run twice'})).toHaveCount(testMode ? 1 : 0);
    await expect(page.getByText(/Range of motion preview/)).toHaveCount(mode==='?trial=rom' ? 1 : 0);
    await expect(page.getByText(/Phone test 3 -/)).toHaveCount(testMode ? 1 : 0);
  }
});
