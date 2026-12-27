import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { listAdminMembers } from '@/lib/data';
import { toDateInput } from '@/lib/format';
import { MembersClient } from './members-client';
import { PageHeader } from '../ui';

export const metadata: Metadata = { title: 'Anggota', robots: { index: false, follow: false } };

export default async function AnggotaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  await searchParams;
  const members = await listAdminMembers();
  return (
    <>
      <PageHeader
        eyebrow="Keanggotaan"
        title="Anggota PMR"
        description="Kelola data dan status anggota. Menonaktifkan anggota tidak menghapus riwayatnya."
      />
      <section aria-labelledby="members-heading" className="mt-6 min-w-0">
        <MembersClient members={members.map((m) => ({
          ...m,
          join_date: toDateInput(m.join_date),
          tenure_start: toDateInput(m.tenure_start),
          tenure_end: toDateInput(m.tenure_end),
        }))} />
      </section>
    </>
  );
}
