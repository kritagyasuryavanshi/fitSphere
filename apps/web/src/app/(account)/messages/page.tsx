import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import { requireSignedIn } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Messages · FitSphere' };

async function Conversations() {
  await requireSignedIn();
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('my_conversations');
  if (error) throw error;
  if (!data.length)
    return (
      // The same empty panel as Today: one line on what fills this page, one way to start.
      <section aria-label="No messages" className="flex flex-col items-start gap-3 rounded-panel bg-mist p-6 md:p-8">
        <p className="m-0 text-[18px] font-medium">No messages yet.</p>
        <p className="m-0 text-[15px] text-ink-soft">A conversation opens when you send a coach a request.</p>
        <Link href="/coaches" className="flex min-h-11 items-center text-[16px] font-semibold underline underline-offset-4">
          Find a coach
        </Link>
      </section>
    );
  return (
    <ul className="m-0 flex list-none flex-col border-t border-line p-0">
      {data.map((c) => (
        <li key={c.conversation_id} className="border-b border-line">
          <Link href={`/messages/${c.conversation_id}`} className="flex min-h-14 items-center justify-between gap-3 py-3 text-[17px] font-medium">
            <span>
              {c.other_name}
              <span className="text-[14px] font-normal text-muted"> · {c.i_am_coach ? 'your client' : 'your coach'}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function ClosedNote({ searchParams }: PageProps<'/messages'>) {
  const { closed } = await searchParams;
  return closed ? (
    <p role="status" className="m-0 text-[15px]">
      Messaging opens with hiring. Your past conversations stay here to read.
    </p>
  ) : null;
}

export default function MessagesPage(props: PageProps<'/messages'>) {
  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 pb-24 pt-8 md:px-10">
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Messages</h1>
      <Suspense fallback={null}>
        <ClosedNote {...props} />
      </Suspense>
      <Suspense fallback={null}>
        <Conversations />
      </Suspense>
    </main>
  );
}
