import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { disciplineOptions } from '@/lib/disciplines';
import { supabaseServer } from '@/lib/supabase/server';
import { uploadsOn } from '@/lib/video-storage';
import { requireRole } from '@/lib/viewer';
import { CoachVideoForm } from './form';

export const metadata: Metadata = { title: 'Video for my athletes · FitSphere Coach' };

async function Form() {
  const viewer = await requireRole('coach');
  const supabase = await supabaseServer();
  const [disciplines, last] = await Promise.all([
    disciplineOptions(supabase),
    supabase.from('content_items').select('discipline_id').eq('author_id', viewer.userId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  return <CoachVideoForm uploads={uploadsOn()} disciplines={disciplines} lastUsed={last.data?.discipline_id ?? ''} />;
}

export default function CoachVideoPage() {
  return (
    <main className="wrap flex flex-col gap-6 pb-20 pt-6 md:pt-8">
      <Link href="/coach/lessons" className="self-start text-[14px] font-medium underline underline-offset-4">
        My lessons
      </Link>
      <h1 className="m-0 font-display text-[40px] font-normal uppercase leading-[0.95] md:text-[56px]">Video for my athletes</h1>
      <p className="m-0 max-w-[620px] text-[16px] text-ink-soft">Only athletes in your programs can watch it. Save it, then add it to a program from the drill library.</p>
      <Suspense fallback={null}>
        <Form />
      </Suspense>
    </main>
  );
}
