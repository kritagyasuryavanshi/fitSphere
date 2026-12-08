import { chromium } from 'playwright';
const [D, m, file] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 1400 } });
p.on('console', (x) => x.type() === 'error' && console.log('console:', x.text().slice(0, 200)));
p.on('pageerror', (e) => console.log('pageerror:', e.message.slice(0, 200)));
await p.goto(`http://localhost:3200/form-check?m=${m}`, { waitUntil: 'networkidle' });
await p.locator('#form-video').setInputFiles(`${D}/${file}.mp4`);
const t0 = Date.now();
await p.getByRole('button', { name: /Check my form/ }).click({ timeout: 10000 });
await p.locator('[aria-live="polite"] :is(section,p)').first().waitFor({ timeout: 180000 });
console.log(`${m}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(await p.locator('[aria-live="polite"]').innerText());
const show = p.getByRole('button', { name: 'Show me' }).first();
if (await show.count()) { await show.click(); await p.waitForTimeout(800); }
await p.screenshot({ path: `${D}/result-${m}.png`, fullPage: true });
await b.close();
