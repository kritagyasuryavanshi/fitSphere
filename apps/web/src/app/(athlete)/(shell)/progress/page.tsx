import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireRole } from '@/lib/viewer';
import { ProgressView } from './progress-view';

export const metadata: Metadata = { title: 'Progress · FitSphere' };

// C-Progress: boxing and S&C. The tab adds ?view=training, so a chosen tab always stays put; ?sport= shows one of the two.
async function Training({ searchParams }: { searchParams: PageProps<'/progress'>['searchParams'] }) {
  const viewer = await requireRole('athlete');
  const { view, sport } = await searchParams;
  const only = sport === 'boxing' || sport === 'sc' ? sport : undefined;
  return <ProgressView sport="training" userId={viewer.userId} stay={view === 'training' || !!only} only={only} />;
}

export default function ProgressPage({ searchParams }: PageProps<'/progress'>) {
  return (
    <main className="wrap flex flex-col gap-10 pb-24 pt-6 md:pt-8">
      <Suspense fallback={null}>
        <Training searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
