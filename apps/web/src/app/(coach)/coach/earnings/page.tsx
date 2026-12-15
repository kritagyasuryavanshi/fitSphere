import Link from 'next/link';
import { formatInr } from '@fitsphere/core';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';

export const metadata: Metadata = { title: 'Earnings · FitSphere Coach' };

// M4-13: what the coach has earned, after FitSphere's fee. Estimates until a CA confirms the fee and tax (Decision 4).
async function Earnings() {
  await requireRole('coach');
  const { data, error } = await (await supabaseServer()).rpc('my_earnings').single();
  if (error) throw error;
  const rows: [string, number, string][] = [
    ['Held', data.held_paise, 'Held for 7 days after payment, or while a refund request is open'],
    ['Ready to pay', data.ready_paise, 'We transfer this to your bank account'],
    ['Paid', data.paid_paise, 'Already in your bank account'],
  ];
  return (
    <>
      <dl className="m-0 grid gap-4 md:grid-cols-3">
        {rows.map(([label, paise, hint]) => (
          <div key={label} className="flex flex-col gap-1 border border-line-strong p-5 rounded-card">
            <dt className="text-[14px] font-medium text-muted">{label}</dt>
            <dd className="m-0 text-[28px] font-semibold tabular-nums">{formatInr(paise)}</dd>
            <dd className="m-0 text-[14px] text-ink-soft">{hint}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 text-[14px] text-muted">
        These are estimates after FitSphere’s 15% fee. The fee is final once our accountant confirms it, before the first payout. Refunded payments are not counted.
      </p>
    </>
  );
}

export default function EarningsPage() {
  return (
    <main className="wrap flex flex-col gap-6 pb-24 pt-6 md:pt-8">
      <Link href="/coach/clients" className="self-start text-[14px] font-medium underline underline-offset-4">
        ← Clients
      </Link>
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">Earnings</h1>
      <Suspense fallback={null}>
        <Earnings />
      </Suspense>
    </main>
  );
}
