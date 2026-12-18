import { Tag } from '@fitsphere/ui';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { movementsFor } from '@/lib/form-check';
import { getViewer } from '@/lib/viewer';
import { Checker } from './checker';

export const metadata: Metadata = { title: 'Free form check for squats, push-ups and punches · FitSphere', description: 'Film a set and get instant feedback on your form. Your video stays on your phone.' };

async function WithMovement({ searchParams }: PageProps<'/form-check'>) {
  const [{ m, trial }, viewer] = await Promise.all([searchParams, getViewer()]);
  const admin = !!viewer?.roles.includes('admin');
  const list = movementsFor(admin);
  const diagnostics = trial === '1' || trial === '2' || trial === '3';
  // Emergency rollback to the earlier worker without exposing the phone-test UI.
  const adaptive = trial === 'rom' || (diagnostics ? trial !== '1' : process.env.FITSPHERE_RECORDED_MODE !== 'compatibility');
  return <Checker strictRange={trial === 'rom'} trial={diagnostics} adaptive={adaptive} initial={list.find((x) => x.id === m)?.id} list={list} admin={admin} />;
}

export default function FormCheckPage(props: PageProps<'/form-check'>) {
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-4 pb-20 pt-8 md:px-10">
      <div className="flex flex-col gap-3">
        <h1 className="m-0 font-display text-[52px] md:text-[80px] font-normal uppercase leading-[0.85]">Form check</h1>
        <p className="m-0 flex flex-wrap items-center gap-2 text-[18px] leading-[1.5] text-ink-soft">
          <Tag variant="volt">AI check, not a coach</Tag>
          Film a set. The checker tracks your joints and points out the most common faults.
        </p>
        <p className="m-0 text-[15px] font-medium">Your video stays on this device. Nothing is uploaded or saved.</p>
      </div>
      <Suspense fallback={<div className="min-h-[320px]" />}>
        <WithMovement {...props} />
      </Suspense>
      <p className="m-0 max-w-[70ch] border-t border-line pt-6 text-[14px] text-muted">
        The checker reads joint angles from one camera, so it can miss things a coach would see, such as a rounded back or your grip. Stop if anything hurts.
      </p>
    </main>
  );
}
