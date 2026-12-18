import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import { requireSignedIn } from '@/lib/viewer';
import { aiSwitches, boxingExperience, equipment as equipmentOptions, labelOf } from '../../welcome/options';
import { logOut, setConsent } from './actions';
import { NameForm } from './name-form';
import { ASK_AI_VISIBLE } from '@/lib/athlete-links';

export const metadata: Metadata = { title: 'Account · FitSphere' };

// Everything an athlete has in one place: link, title, one line on what is there.
const SHORTCUTS: [string, string, string][] = [
  ['/account/programs', 'My programs', 'Programs you joined, and where you are in them'],
  ['/coaching', 'Your coaching', 'Your coach, paid coaching and other coaches'],
  ['/account/feedback', 'Coach feedback', 'Notes from your coach on your sessions'],
  ['/messages', 'Messages', 'Talk to the coaches you hire'],
  ['/account/saved', 'Saved and completed lessons', 'Lessons you kept for later or finished'],
  ['/account/notifications', 'Notifications', 'What FitSphere told you lately'],
];

const OWNER: typeof SHORTCUTS = [['/admin', 'Owner dashboard', 'Sign-ups, coaches and what waits for you']];

function Switch({ purpose, label, hint, on }: { purpose: string; label: string; hint: string; on: boolean }) {
  // A plain form, so the change is saved on the server at once; the newest consent row is the answer.
  return (
    <form action={setConsent} className="flex items-start justify-between gap-4 border-t border-line py-4">
      <input type="hidden" name="purpose" value={purpose} />
      <input type="hidden" name="on" value={on ? 'no' : 'yes'} />
      <div className="flex flex-col gap-1">
        <p className="m-0 text-[16px] font-medium">{label}</p>
        <p className="m-0 text-[14px] text-muted">
          {on ? 'On.' : 'Off.'} {hint}
        </p>
      </div>
      <button
        type="submit"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className={`relative h-7 w-12 flex-none cursor-pointer rounded-pill transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? 'bg-ink' : 'bg-line-strong'}`}
      >
        <span aria-hidden="true" className={`absolute top-1 size-5 rounded-full bg-paper transition-all ${on ? 'left-6' : 'left-1'}`} />
      </button>
    </form>
  );
}

async function Account() {
  const viewer = await requireSignedIn();
  const supabase = await supabaseServer();
  const [{ data: prefs }, { data: categories }, { data: basics }, { data: consents }, { data: notices }] = await Promise.all([
    supabase.from('athlete_prefs').select('category_id, answers').eq('user_id', viewer.userId),
    supabase.from('categories').select('id, name').order('sort'),
    supabase.from('athlete_basics').select('days_per_week, equipment').eq('user_id', viewer.userId).maybeSingle(),
    supabase.from('consents').select('purpose, granted, notice_version').eq('user_id', viewer.userId).order('created_at', { ascending: false }),
    supabase.from('consent_notices').select('purpose, version').eq('is_current', true),
  ]);
  const chosen = new Set((prefs ?? []).map((p) => p.category_id));
  const boxing = (prefs ?? []).find((p) => p.category_id === 'boxing')?.answers as Record<string, unknown> | undefined;
  // Rows come newest first, so the first one per purpose is the current answer. A yes counts only for the
  // current wording: after the notice changes, the switch shows Off until the person agrees again.
  const isOn = (purpose: string) => {
    const latest = consents?.find((c) => c.purpose === purpose);
    return latest?.granted === true && latest.notice_version === notices?.find((n) => n.purpose === purpose)?.version;
  };

  const training: [string, string][] = [['Sports', (categories ?? []).filter((c) => chosen.has(c.id)).map((c) => c.name).join(', ') || 'Not selected']];
  if (boxing?.experience) training.push(['Experience', labelOf(boxingExperience, boxing.experience)]);
  if (basics) {
    training.push(['Days a week', String(basics.days_per_week)]);
    training.push(['Equipment', basics.equipment.map((e) => labelOf(equipmentOptions, e)).join(', ') || 'None']);
  }

  return (
    <>
      <section aria-labelledby="prof" className="rounded-panel flex flex-wrap items-center gap-5 bg-ink p-6 text-paper md:p-8">
        <span aria-hidden="true" className="flex size-20 flex-none items-center justify-center rounded-full bg-volt font-display text-[40px] text-ink">
          {(viewer.name.trim()[0] ?? '?').toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="prof" className="m-0 font-display text-[36px] font-normal uppercase leading-none">
            {viewer.name || 'Your profile'}
          </h2>
          <p className="m-0 break-all text-[15px] text-[#d0d0d2]">{viewer.email}</p>
          <p className="m-0 text-[13px] text-[#b5b5b7]">We send sign-in links here.</p>
        </div>
      </section>

      <nav aria-label="Your things" className="grid gap-3 sm:grid-cols-2">
        {[...(viewer.roles.includes('admin') ? OWNER : []), ...SHORTCUTS].map(([href, title, hint]) => (
          <Link key={href} href={href} className="group flex min-h-[88px] items-center justify-between gap-4 border border-line p-5 lift hover:border-ink hover:text-ink rounded-card">
            <span className="flex flex-col gap-1">
              <span className="text-[17px] font-semibold">{title}</span>
              <span className="text-[14px] text-muted">{hint}</span>
            </span>
            <span aria-hidden="true" className="text-[20px] transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="name" className="flex flex-col gap-4 rounded-panel border border-line p-6">
        <h2 id="name" className="m-0 text-[20px] font-semibold">
          Profile
        </h2>
        <NameForm name={viewer.name} />
      </section>

      <section aria-labelledby="train" className="flex flex-col gap-3 rounded-panel border border-line p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="train" className="m-0 text-[20px] font-semibold">
            Training
          </h2>
          <Link href="/welcome/1" className="text-[15px] font-medium underline">
            Edit
          </Link>
        </div>
        <dl className="m-0 border-t border-line">
          {training.map(([term, value]) => (
            <div key={term} className="flex justify-between gap-4 border-b border-line py-3 text-[15px]">
              <dt className="text-muted">{term}</dt>
              <dd className="m-0 text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {ASK_AI_VISIBLE ? (
        <section aria-labelledby="ai" className="flex flex-col rounded-panel border border-line px-6 pt-6">
          <h2 id="ai" className="m-0 mb-2 text-[20px] font-semibold">
            AI and privacy
          </h2>
          {aiSwitches.map((s) => (
            <Switch key={s.purpose} {...s} on={isOn(s.purpose)} />
          ))}
        </section>
      ) : null}

      <section aria-labelledby="data" className="flex flex-col gap-4 rounded-panel border border-line p-6">
        <h2 id="data" className="m-0 text-[20px] font-semibold">
          Your data
        </h2>
        <div className="flex flex-wrap gap-3">
          {/* A plain link: the browser downloads the file the route returns. */}
          <a href="/account/download" className={buttonClass({ variant: 'light' })}>
            Download my data
          </a>
          <Link href="/legal/privacy" className="self-center text-[15px] underline">
            Read the privacy policy
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-danger-soft bg-danger-soft p-4">
          <div>
            <p className="m-0 text-[16px] font-medium">Delete account</p>
            <p className="m-0 text-[14px] text-ink-soft">Removes your profile, logs and saved lessons. This cannot be undone.</p>
          </div>
          <Link href="/account/delete" className={buttonClass({ variant: 'danger' })}>
            Delete account
          </Link>
        </div>
      </section>

      <form action={logOut}>
        <button type="submit" className={buttonClass({ variant: 'light' })}>
          Log out
        </button>
      </form>
    </>
  );
}

// T-Account. The other account pages in the mockup's side menu (programs, feedback, saved) come with their features.
export default function AccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-4 py-10 md:px-10">
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Account</h1>
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </main>
  );
}
