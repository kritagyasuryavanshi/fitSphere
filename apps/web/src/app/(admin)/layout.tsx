import { CoachShell } from '@/components/layout/headers';

// The coach shell with the owner's links: Overview, People, Credential checks, Reports and Payouts. Each page checks the role itself with requireRole.
export default function AdminLayout({ children }: LayoutProps<'/'>) {
  return <CoachShell owner>{children}</CoachShell>;
}
