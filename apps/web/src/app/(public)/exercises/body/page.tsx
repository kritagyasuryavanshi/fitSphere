import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exercises, muscleGroups, muscleParts } from '@/lib/exercises';
import { BodyPicker } from './body-picker';

export const metadata: Metadata = { title: '3D body: tap a muscle, see its exercises · FitSphere', description: 'Turn a 3D body, tap a muscle and see the exercises that mainly work it.' };

export default function BodyPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-20 pt-8 md:px-10 xl:px-20">
      <div className="flex flex-col gap-3">
        <Link href="/exercises" className="inline-flex min-h-11 items-center self-start text-[14px] font-medium underline underline-offset-4">
          All exercises
        </Link>
        <h1 className="m-0 font-display text-[52px] font-normal uppercase leading-[0.85] md:text-[80px]">Tap a muscle</h1>
      </div>
      <Suspense fallback={<div className="min-h-screen" />}>
        <BodyPicker groups={muscleGroups(exercises())} parts={muscleParts(exercises())} />
      </Suspense>
      {/* The licence asks for this credit, and for our edited model to stay under the same licence. */}
      <p className="m-0 text-[13px] text-muted">
        3D body: edited from <a href="https://github.com/LluisV/Z-Anatomy" className="underline underline-offset-2">Z-Anatomy</a>, the open source atlas of anatomy (CC BY-SA 4.0), and BodyParts3D, The Database Center for Life Science (CC BY-SA 2.1 Japan). Our{' '}
        <a href="/models/body.glb" download className="underline underline-offset-2">edited model</a> is under <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="underline underline-offset-2">CC BY-SA 4.0</a>.
      </p>
    </main>
  );
}
