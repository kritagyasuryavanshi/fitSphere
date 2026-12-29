import { Button, buttonClass } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { requireSignedIn } from '@/lib/viewer';
import { deleteAccount } from '../actions';

export const metadata: Metadata = { title: 'Delete your account? · FitSphere' };

async function Confirm({ searchParams }: { searchParams: PageProps<'/account/delete'>['searchParams'] }) {
  const viewer = await requireSignedIn();
  const { error } = await searchParams;
  // Train opens only for an athlete who finished sign-up, so only they can have workouts there.
  const trains = viewer.roles.includes('athlete') && !viewer.nextStep;
  return (
    <section role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-text dlg-browser" className="flex flex-col gap-5 border border-line-strong p-6 rounded-card">
      <h1 id="dlg-title" className="m-0 font-display text-[40px] font-normal uppercase leading-[0.95]">
        Delete your account?
      </h1>
      <p id="dlg-text" className="m-0 text-[16px] leading-[1.6] text-ink-soft">
        This removes your profile, session logs and saved lessons. Your coaches lose access at once. Payment records are kept, without your name. You cannot undo this.
      </p>
      <div id="dlg-browser" className="flex flex-col gap-2 rounded-card bg-mist p-4 text-[15px] leading-[1.6] text-ink-soft">
        <p className="m-0">
          <strong className="font-semibold text-ink">It does not erase what is saved only in your browser.</strong> Erase that first, in each browser you used. After your account is deleted, you cannot open it here to erase it.
        </p>
        <ul className="m-0 flex flex-col gap-1 pl-5">
          {trains ? (
            <li>
              Workouts you logged in{' '}
              <Link href="/train" className="underline underline-offset-4">
                Train
              </Link>
              : finish or discard an open workout, then choose “Erase this history” if it shows.
            </li>
          ) : null}
          <li>
            Meals and water, if you turned on saving in{' '}
            <Link href="/nutrition" className="underline underline-offset-4">
              Food
            </Link>
            : open “More tools”, then “Journal settings” in the food journal, then choose “Erase my journal”.
          </li>
          {trains ? <li>Your place in the last planned session, and any set that was not sent: clear this site’s data to erase them.</li> : null}
        </ul>
        <p className="m-0">Clearing this site’s data in your browser settings also removes them.</p>
      </div>
      {error === 'admin' ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          You are an admin. Ask another admin to remove your admin role first, so FitSphere always has one.
        </p>
      ) : null}
      {error === 'coaching' ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          Your coaching still renews each month. Cancel it on{' '}
          <Link href="/coaching" className="underline underline-offset-4">
            Your coaching
          </Link>{' '}
          first, then delete your account.
        </p>
      ) : null}
      {error === 'payouts' ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          You have payouts still to come. Delete your account once they are paid.
        </p>
      ) : null}
      {error === 'clients' ? (
        <p role="alert" className="m-0 text-[15px] font-medium text-danger">
          You have paying clients, or a request waiting for payment. Their coaching must end before you can delete your account.
        </p>
      ) : null}
      <form action={deleteAccount} className="flex flex-wrap gap-3">
        <Button type="submit" variant="danger">
          Delete my account
        </Button>
        <Link href="/account" className={buttonClass({ variant: 'light' })}>
          Keep my account
        </Link>
      </form>
    </section>
  );
}

// T-ConfirmDelete: deleting needs this screen; the button lives only here.
export default function DeletePage({ searchParams }: PageProps<'/account/delete'>) {
  return (
    <main className="mx-auto flex max-w-xl flex-col px-4 py-16">
      <Suspense fallback={null}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
