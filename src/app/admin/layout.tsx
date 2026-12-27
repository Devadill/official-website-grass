import { getSessionUser } from '@/lib/session';
import type { ReactNode } from 'react';
import { AdminShell } from './admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) return <>{children}</>;

  return (
    <AdminShell role={user.role} username={user.username}>
      {children}
    </AdminShell>
  );
}
