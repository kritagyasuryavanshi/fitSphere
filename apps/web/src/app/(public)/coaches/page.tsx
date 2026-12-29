import { buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { CoachCard } from '@/components/coach-card';
import { FilterForm } from '@/app/(public)/learn/[category]/filter-form';
import { ShowMore } from '@/components/show-more';
import { MomentLoader } from '@/components/moment-loader';
import { eyebrow, h2, h3, lead } from '@/components/type';
import { hiringOpen, hiringStatus } from '@/lib/hiring';
import { rupeesToPaise } from '@/lib/money';
import { supabaseServer } from '@/lib/supabase/server';
import { getViewer } from '@/lib/viewer';

export const metadata: Metadata = {
  title: 'Find a coach · FitSphere',
  description: 'Compare coaches by sport, goal, price and credentials.',
};

// The fixed sort keys. None of them uses payment or paid placement.
const SORTS = [
  ['best', 'Best match'],
  ['rating', 'Highest rated'],
  ['price', 'Price, low to high'],
  ['checked', 'Credentials checked'],
] as const;
const EXPERIENCE = [
  ['<5', 'Under 5 years'],
  ['5-10', '5 to 10 years'],
  ['10+', '10+ years'],
] as const;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

type Options = readonly (readonly [string, string])[];

function Select({ name, label, value, options, empty = 'Any' }: { name: string; label: string; value?: string; options: Options; empty?: string }) {
  // A value from the URL shows as chosen whatever its letter case; one no live coach has any more still shows, so it can be cleared.
  const match = value ? options.find(([v]) => v.toLowerCase() === value.toLowerCase()) : undefined;
  const list = value && !match ? [...options, [value, value] as const] : options;
  return (
    <label className="flex flex-col gap-1.5 text-[15px] font-medium">
      {label}
      <select name={name} defaultValue={match?.[0] ?? value ?? ''} className="min-h-11 border border-line-strong bg-paper px-3 text-[15px] font-normal rounded-xl">
        <option value="">{empty}</option>
        {list.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

async function Directory({ searchParams }: PageProps<'/coaches'>) {
  const sp = await searchParams;
  const f = {
    specialty: one(sp.specialty),
    format: one(sp.format) === 'online' || one(sp.format) === 'in_person' ? one(sp.format) : undefined,
    city: one(sp.city),
    min: one(sp.min),
    max: one(sp.max),
    rating: one(sp.rating) === '4.5' || one(sp.rating) === '4' ? one(sp.rating) : undefined,
    experience: EXPERIENCE.some(([v]) => v === one(sp.experience)) ? one(sp.experience) : undefined,
    checked: one(sp.checked) === 'on',
    language: one(sp.language),
    sort: SORTS.some(([v]) => v === one(sp.sort)) ? one(sp.sort)! : 'best',
  };
  // Any filter chosen (the sort order is not a filter), so an empty list can say why.
  const filtered = Object.entries(f).some(([k, v]) => k !== 'sort' && v !== undefined && v !== false && v !== '');
  const minPaise = f.min ? rupeesToPaise(f.min) : null;
  const maxPaise = f.max ? rupeesToPaise(f.max) : null;

  // The cookie client reads Date.now() as soon as it is created, which a prerender refuses, so wait for the request first.
  await connection();
  const supabase = await supabaseServer();
  const viewer = await getViewer();
  const [choices, shown, mine] = await Promise.all([
    supabase.rpc('coach_filter_options'),
    supabase.rpc('find_coaches', {
      specialty: f.specialty,
      format: f.format,
      city: f.city,
      min_paise: minPaise ?? undefined,
      max_paise: maxPaise ?? undefined,
      min_rating: f.rating ? Number(f.rating) : undefined,
      experience: f.experience,
      checked_only: f.checked,
      language: f.language,
      sort: f.sort,
    }),
    viewer ? supabase.from('shortlists').select('coach_id') : Promise.resolve({ data: [], error: null }),
  ]);
  if (choices.error) throw choices.error;
  if (shown.error) throw shown.error;
  if (mine.error) throw mine.error;
  const listed = new Set((mine.data ?? []).map((r) => r.coach_id));
  // Filter choices come from every live coach, so each one can match someone.
  const of = (kind: string): Options => choices.data.filter((o) => o.kind === kind).map((o) => [o.value, o.value] as const);

  // Nine filters for a handful of coaches outweigh the coaches. They show from 5 live coaches, or when a link sets one.
  const showFilters = filtered || shown.data.length >= 5;

  return (
    <div className="flex flex-col gap-8">
      {showFilters ? (
        <aside aria-label="Filters" className="rounded-panel bg-mist p-5 md:p-6">
          <FilterForm>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Select name="specialty" label="Specialty" value={f.specialty} options={of('specialty')} />
              <Select name="format" label="Format" value={f.format} options={[['online', 'Online'], ['in_person', 'In person']]} />
              <Select name="city" label="City" value={f.city} options={of('city')} />
              <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
                <legend className="pb-1.5 text-[15px] font-medium">Monthly price</legend>
                <div className="flex gap-2">
                  <label className="flex flex-1 flex-col gap-1 text-[13px] text-muted">
                    Min ₹
                    <input name="min" inputMode="decimal" defaultValue={f.min ?? ''} className="min-h-11 w-full border border-line-strong px-3 text-[15px] text-ink rounded-xl" />
                  </label>
                  <label className="flex flex-1 flex-col gap-1 text-[13px] text-muted">
                    Max ₹
                    <input name="max" inputMode="decimal" defaultValue={f.max ?? ''} className="min-h-11 w-full border border-line-strong px-3 text-[15px] text-ink rounded-xl" />
                  </label>
                </div>
                {(f.min && minPaise === null) || (f.max && maxPaise === null) ? <p className="m-0 text-[13px] text-danger">Enter prices as rupees, like 4500.</p> : null}
              </fieldset>
              <Select name="rating" label="Rating" value={f.rating} options={[['4.5', '4.5 and up'], ['4', '4.0 and up']]} />
              <Select name="experience" label="Experience" value={f.experience} options={EXPERIENCE} />
              <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
                <input type="checkbox" name="checked" defaultChecked={f.checked} className="size-[18px] accent-ink" />
                Credentials checked
              </label>
              <Select name="language" label="Language" value={f.language} options={of('language')} />
              <Select name="sort" label="Sort by" value={f.sort === 'best' ? undefined : f.sort} options={SORTS.slice(1)} empty="Best match" />
            </div>
          </FilterForm>
        </aside>
      ) : null}

      <section aria-label="Coaches">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="m-0 text-[16px] font-medium text-muted">
            {shown.data.length} {shown.data.length === 1 ? 'coach' : 'coaches'}
          </p>
          {viewer ? (
            <Link href="/shortlist" className="text-[15px] font-medium underline underline-offset-4">
              Your shortlist
            </Link>
          ) : null}
        </div>
        {shown.data.length ? (
          <ShowMore
            // A new search starts from its first coaches.
            key={JSON.stringify(f)}
            noun="coaches"
            className="m-0 mt-4 grid list-none gap-6 p-0 md:grid-cols-2 lg:grid-cols-3"
            items={[
              ...shown.data.map((c) => <CoachCard key={c.coach_id} c={c} shortlist={viewer?.userId === c.coach_id ? null : { on: listed.has(c.coach_id), signedIn: !!viewer }} />),
              ...(showFilters ? [] : [
              <li key="founding" className="flex flex-col justify-between gap-6 rounded-card border border-line-strong p-6">
                <div className="flex flex-col gap-3">
                  <h2 className={h3}>Founding coaches wanted</h2>
                  <p className="m-0 text-[16px] leading-[1.5]">FitSphere is starting with a few coaches in boxing, strength and conditioning, and the gym. Build programs, share one link, and see who trained.</p>
                </div>
                <Link href="/for-coaches" className="draw self-start pb-0.5 text-[16px] font-semibold">
                  Coach with FitSphere
                </Link>
              </li>,
              ]),
            ]}
          />
        ) : (
          <p className="mt-4 text-[16px]">
            {filtered ? (
              <>
                No coach matches these filters. <Link href="/coaches" className="underline underline-offset-4">Clear filters</Link>
              </>
            ) : (
              'No coaches are live yet. Coaches appear here once FitSphere approves their profile.'
            )}
          </p>
        )}
        <p className="mt-8 text-[14px] text-ink-soft">Order never depends on payment. Ratings come only from clients who paid for coaching on FitSphere.</p>
      </section>
    </div>
  );
}

async function Status() {
  const open = await hiringOpen();
  return (
    <p className="m-0 min-h-6 text-[16px] font-semibold text-volt">
      {hiringStatus(open)} {open ? '' : 'You can still shortlist a coach.'}
    </p>
  );
}

// The hero is the window less the 65px fixed header; the directory is at least one whole window.
const split = 'grid grid-cols-1 items-start gap-x-6 gap-y-10 md:grid-cols-12';

export default function CoachesPage(props: PageProps<'/coaches'>) {
  return (
    <main>
      <section data-enter className="hero -mt-[65px] bg-ink pt-[65px] text-paper">
        <div className="wrap flex min-h-[calc(100svh-65px)] flex-col justify-center py-12 md:py-14">
          <div className={`hero-text ${split} items-center`}>
          <div className="flex flex-col gap-6 md:col-span-7">
            <p className={`${eyebrow} animate-enter text-mist`}>₹0 to browse · boxing, strength, gym</p>
            <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.94] [--d:80ms] md:text-[clamp(64px,6.4vw,104px)]">
              Find a <span className="text-volt">boxing, strength or gym coach.</span>
            </h1>
            <p className={`${lead} animate-enter text-mist [--d:160ms]`}>This is a beta with only a few coaches. See who is live, check their price and credentials, and shortlist the ones you like.</p>
            <Suspense fallback={<p className="m-0 min-h-6" />}>
              <Status />
            </Suspense>
            <div className="flex animate-enter flex-wrap gap-3 [--d:240ms]">
              <a href="#directory" className={buttonClass({ variant: 'volt' })}>
                Browse the coaches
              </a>
              <Link href="/for-coaches" className={buttonClass({ variant: 'light' })}>
                Coach with FitSphere
              </Link>
            </div>
          </div>
          {/* The dealt moment, liquid-hover: the pointer ripples the photograph. */}
          <figure
            data-moment="liquid-hover"
            data-moment-opts='{"strength": 0.7}'
            className="relative m-0 aspect-[2/1] animate-enter overflow-hidden rounded-panel [--d:200ms] md:col-span-5 md:aspect-auto md:h-[min(600px,calc(100svh-240px))]"
          >
            <Image src="/images/gloves-red.jpg" alt="A pair of red boxing gloves" fill priority sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
          </figure>
          <MomentLoader />
        </div>
        </div>
      </section>
      <section id="directory" aria-labelledby="directoryh" className="scroll-mt-20">
        <div className="wrap flex flex-col gap-8 py-16 md:py-24">
          <h2 id="directoryh" className={h2}>
            The coach directory
          </h2>
          <Suspense fallback={null}>
            <Directory {...props} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
