import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { movements } from '@/lib/form-check';
import { requireRole } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Calibrate the form check · FitSphere Admin' };

// D4 in docs/memory/decision-movement-cards.md: a check goes live after it gets at least 5 of 6 real clips right.
async function Guide() {
  await requireRole('admin');
  const waiting = movements.filter((m) => !m.calibrated);
  if (!waiting.length) return <p className="m-0 bg-mist p-6 text-[16px] text-ink-soft rounded-card">Every movement is calibrated.</p>;
  return (
    <ul aria-label="Movements to calibrate" className="m-0 flex list-none flex-col gap-4 p-0">
      {waiting.map((m) => (
        <li key={m.id} className="flex flex-col gap-3 border border-line p-5 rounded-card">
          <h2 className="m-0 text-[20px] font-semibold">{m.name}</h2>
          <p className="m-0 text-[15px] text-ink-soft">
            {m.camera === 'front' ? 'Facing the camera' : 'Side on to the camera'}, 2 to 3 metres away, whole body in frame. {m.hold ? 'Hold 20 seconds per clip.' : '3 to 5 reps per clip.'}
          </p>
          <ol className="m-0 flex flex-col gap-1 pl-5 text-[16px]">
            <li>3 clips with good form.</li>
            {(m.film ?? []).map((f) => (
              <li key={f}>1 clip: {f.charAt(0).toLowerCase() + f.slice(1)}.</li>
            ))}
          </ol>
          <Link href={`/form-check?m=${m.id}`} className="self-start text-[15px] font-medium underline underline-offset-4">
            Open the {m.name} check
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function CalibratePage() {
  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-6 px-4 pb-20 pt-8 md:px-10">
      <h1 className="m-0 font-display text-[48px] font-normal uppercase leading-[0.92] md:text-[64px]">Calibrate the form check</h1>
      <p className="m-0 max-w-[65ch] text-[16px] leading-[1.5] text-ink-soft">
        Film 6 clips per movement and run each one through its check. When the check gets at least 5 of 6 right, tell Claude to switch the movement on for everyone. The clips stay on your phone.
      </p>
      <Suspense fallback={null}>
        <Guide />
      </Suspense>
    </main>
  );
}
