import { expect, test, type Page } from '@playwright/test';
import { admin, coachWithProgram, createUser, signInWithEmail } from './helpers';

// Not a test: it takes the app screenshots that the home and /for-coaches pages show.
// Run it by hand when those screens change, against the local seeded database:
//   SHOTS=1 npx playwright test app-shots --project=phone
// It writes JPEGs to public/images/app/. The pages label them "Example screen with sample data".
test.skip(!process.env.SHOTS, 'Set SHOTS=1 to retake the marketing screenshots.');
// It writes users and logs with the service key, so it refuses any database but the local one.
const dbHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://invalid').hostname;
if (process.env.SHOTS && !['127.0.0.1', 'localhost'].includes(dbHost)) throw new Error(`app-shots runs only against the local database, not ${dbHost}`);
test.use({ deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata' });

const india = (offsetDays = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + offsetDays * 86_400_000));
const out = (name: string) => `public/images/app/${name}.jpg`;

async function shot(page: Page, name: string) {
  // Hide the Next dev indicator, the cookie note and any toast.
  await page.addStyleTag({ content: 'nextjs-portal,[data-nextjs-toast]{display:none!important}' });
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: out(name), type: 'jpeg', quality: 82, animations: 'disabled' });
}

test('app screenshots', async ({ page }) => {
  test.setTimeout(180_000);
  const db = admin();
  const boxingDay = (day: number, title: string) => ({
    day,
    title,
    items: [
      { slug: 'jab', type: 'rounds' as const, prescription: { rounds: 3, work_s: 120, rest_s: 60 }, cue: 'Snap it back to the chin.' },
      { slug: 'one-two', type: 'rounds' as const, prescription: { rounds: 3, work_s: 120, rest_s: 60 } },
      { slug: 'skipping', type: 'time' as const, prescription: { seconds: 300 } },
    ] as { slug: string; type: 'rounds' | 'time'; prescription: Record<string, number>; cue?: string }[],
  });
  const boxing = await coachWithProgram('Fight Camp Basics', {
    coachName: 'Vikram',
    sessions: [boxingDay(1, 'Jab and footwork'), boxingDay(2, 'The one-two'), boxingDay(3, 'Bag rounds')],
  });
  const gym = await coachWithProgram('Build Muscle 6 Weeks', {
    category: 'gym',
    coachName: 'Ananya',
    sessions: [
      {
        day: 1,
        title: 'Upper A',
        items: [
          { slug: 'barbell-bench-press', type: 'sets', prescription: { sets: 3, reps: 8, load_kg: 60 } },
          { slug: 'barbell-row', type: 'sets', prescription: { sets: 3, reps: 10, load_kg: 50 } },
          { slug: 'overhead-press', type: 'sets', prescription: { sets: 3, reps: 8, load_kg: 35 } },
        ],
      },
    ],
  });

  // The builder edits the draft (version 2), so it gets a copy of the live sessions.
  const { data: v2 } = await db.from('program_versions').select('id').eq('program_id', boxing.programId).eq('version', 2).single();
  const { data: live } = await db
    .from('program_sessions')
    .select('week, day, position, title, session_items(position, item_id, type, prescription, cue), program_versions!inner(program_id, version)')
    .eq('program_versions.program_id', boxing.programId)
    .eq('program_versions.version', 1);
  for (const s of live ?? []) {
    const { data: row } = await db.from('program_sessions').insert({ version_id: v2!.id, week: s.week, day: s.day, position: s.position, title: s.title }).select('id').single();
    await db.from('session_items').insert(s.session_items.map((i) => ({ ...i, session_id: row!.id })));
  }

  // Kabir follows both programs and has six weeks of gym history.
  const kabir = await createUser(['athlete'], { name: 'Kabir' });
  for (const p of [boxing.programId, gym.programId]) {
    expect((await db.from('enrollments').insert({ athlete_id: kabir.id, program_id: p, start_date: india() })).error).toBeNull();
  }
  const ids = Object.fromEntries(
    ((await db.from('content_items').select('id, slug').in('slug', ['barbell-bench-press', 'barbell-row', 'overhead-press'])).data ?? []).map((r) => [r.slug, r.id]),
  );
  const lifts: [string, number][] = [['barbell-bench-press', 50], ['barbell-row', 42.5], ['overhead-press', 27.5]];
  const { data: upperA } = await db.from('program_sessions').select('id, program_versions!inner(program_id, version)').eq('program_versions.program_id', gym.programId).eq('program_versions.version', 1).single();
  // Five weeks of history, then today's scheduled workout, each 2.5 kg up.
  for (let week = 5; week >= 0; week--) {
    const today = week === 0 ? { session_id: upperA!.id, program_id: gym.programId } : {};
    const { data: log } = await db.from('session_logs').insert({ athlete_id: kabir.id, category_id: 'gym', title: 'Upper A', on_date: india(-week * 7), completed_at: new Date().toISOString(), ...today }).select('id').single();
    for (const [i, [slug, start]] of lifts.entries()) {
      const { data: item } = await db.from('item_logs').insert({ log_id: log!.id, position: i + 1, item_id: ids[slug], type: 'sets' }).select('id').single();
      const load = start + (5 - week) * 2.5;
      await db.from('set_logs').insert([1, 2, 3].map((n) => ({ item_log_id: item!.id, set_no: n, reps: 8, load_kg: load, rpe: 8 })));
    }
  }

  // Three more athletes for the coach's roster.
  const { data: sessions } = await db
    .from('program_sessions')
    .select('id, day, program_versions!inner(program_id, version)')
    .eq('program_versions.program_id', boxing.programId)
    .eq('program_versions.version', 1)
    .order('day');
  const roster: [string, number, number[], string][] = [['Neha', -3, [1, 2, 3], 'Gassed by round 3 of the bag work.'], ['Arjun', -2, [1, 2], ''], ['Ravi', -6, [], '']];
  for (const [name, start, days, note] of roster) {
    const a = await createUser(['athlete'], { name });
    await db.from('enrollments').insert({ athlete_id: a.id, program_id: boxing.programId, start_date: india(start) });
    for (const day of days) {
      const last = day === days.at(-1);
      const { data: log } = await db
        .from('session_logs')
        .insert({ athlete_id: a.id, program_id: boxing.programId, session_id: sessions![day - 1]!.id, on_date: india(start + day - 1), category_id: 'boxing', title: `Day ${day}`, completed_at: new Date().toISOString(), note: last ? note : '' })
        .select('id')
        .single();
      await db.from('item_logs').insert({ log_id: log!.id, position: 1, type: 'rounds', technique: 4, effort: last && note ? 9 : 7 });
    }
  }

  // Athlete screens.
  await signInWithEmail(page, kabir.email);
  await page.goto('/today');
  await expect(page.getByRole('link', { name: /Start session: Jab and footwork/ })).toBeVisible();
  await shot(page, 'today');

  await page.goto('/progress/gym');
  await expect(page.getByRole('row', { name: /Barbell bench press/ })).toBeVisible();
  await shot(page, 'progress');

  await page.clock.install();
  await page.goto('/today');
  await page.getByRole('link', { name: /Start session: Jab and footwork/ }).click();
  await page.getByRole('button', { name: 'Start timer' }).click();
  await page.clock.runFor(43_000);
  await expect(page.getByRole('timer')).toHaveText('1:17');
  await shot(page, 'timer');

  // Coach screens.
  await page.context().clearCookies();
  const coachPage = await page.context().browser()!.newPage({ viewport: page.viewportSize()!, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Kolkata' });
  await signInWithEmail(coachPage, boxing.coach.email);
  await coachPage.goto('/coach');
  await expect(coachPage.getByRole('list', { name: 'Athletes this week' })).toBeVisible();
  await shot(coachPage, 'coach-roster');

  await coachPage.goto(`/coach/programs/${boxing.programId}`);
  await expect(coachPage.getByText('Jab and footwork').first()).toBeVisible();
  // Start the picture at the week picker, where the sessions are.
  const weeks = await coachPage.getByText('Week 1', { exact: true }).first().boundingBox();
  await coachPage.evaluate((y) => window.scrollTo(0, y), (weeks?.y ?? 0) - 24);
  await shot(coachPage, 'coach-builder');

  await coachPage.goto(`/coach/programs/${boxing.programId}/invite`);
  // Show the production address, not localhost.
  await coachPage.evaluate(() => document.querySelectorAll('input').forEach((i) => (i.value = i.value.replace(location.origin, 'https://fit-sphere-xi.vercel.app'))));
  await shot(coachPage, 'coach-invite');
});
