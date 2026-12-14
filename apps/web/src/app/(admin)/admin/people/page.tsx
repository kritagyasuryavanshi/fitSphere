import { Button } from '@fitsphere/ui';
import type { Metadata } from 'next';
import Form from 'next/form';
import { Suspense } from 'react';
import { Icon } from '@/components/layout/icons';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/viewer';
import { inviteToBeta } from './actions';
import { Applications } from './applications';
import { PeopleTable } from './people-table';

export const metadata: Metadata = { title: 'People · FitSphere Admin' };

const joined = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

async function People({ searchParams }: { searchParams: PageProps<'/admin/people'>['searchParams'] }) {
  const viewer = await requireRole('admin');
  const { q, invite, email } = await searchParams;
  const search = typeof q === 'string' ? q.slice(0, 100) : '';
  const { data, error } = await (await supabaseServer()).rpc('admin_list_people', { search });
  if (error) throw new Error(`Could not list people: ${error.message}`);

  const people = (data ?? []).map((p) => ({
    id: p.id,
    name: p.display_name,
    email: p.email,
    roles: p.roles,
    joined: joined.format(new Date(p.joined)),
    self: p.id === viewer.userId,
  }));

  return (
    <>
      <section aria-labelledby="invite" className="flex flex-col gap-3">
        <h2 id="invite" className="m-0 text-[22px] font-medium">
          Invite to the beta
        </h2>
        <p className="m-0 text-[15px] text-ink-soft">While the beta is invite only, people finish sign-up with an invite from you or with a coach&rsquo;s program link. Send the people you invite the site link yourself.</p>
        <form action={inviteToBeta} className="flex max-w-[520px] flex-wrap items-end gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor="invite-email" className="text-[14px] font-medium">
              Email address
            </label>
            <input id="invite-email" name="email" type="email" required autoComplete="off" className="min-h-12 border border-line-strong px-3.5 text-[16px] rounded-xl" />
          </div>
          <Button type="submit">Invite</Button>
        </form>
        {invite === 'sent' ? (
          <p role="status" className="m-0 text-[15px] font-medium text-success">
            {typeof email === 'string' ? email : 'The address'} can now sign up.
          </p>
        ) : invite === 'failed' ? (
          <p role="alert" className="m-0 text-[15px] font-medium text-danger">
            That address could not be invited. Check it and try again.
          </p>
        ) : null}
      </section>
      <Applications viewerId={viewer.userId} />
      <h2 className="m-0 text-[22px] font-medium">Everyone</h2>
      <Form action="/admin/people" role="search" className="flex max-w-[420px] items-center gap-2 border border-line-strong px-3.5 focus-within:outline-2 focus-within:outline-ink">
        <Icon name="search" size={20} />
        <label htmlFor="people-search" className="sr-only">
          Search people
        </label>
        <input
          id="people-search"
          name="q"
          type="search"
          defaultValue={search}
          placeholder="Search by name or email"
          className="min-h-12 w-full bg-transparent text-[16px] outline-none"
        />
      </Form>
      <PeopleTable people={people} />
    </>
  );
}

// R-Roles. Credential checks and reports (M4) join this page later.
export default function PeoplePage({ searchParams }: PageProps<'/admin/people'>) {
  return (
    <main className="wrap flex flex-col gap-6 pb-24 pt-6 md:pt-8">
      <h1 className="m-0 animate-enter font-display text-[52px] font-normal uppercase leading-[0.92] md:text-[80px]">People</h1>
      <p className="m-0 text-[16px] text-ink-soft">Only admins grant the coach or reviewer role. Every change is logged.</p>
      <Suspense fallback={null}>
        <People searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
