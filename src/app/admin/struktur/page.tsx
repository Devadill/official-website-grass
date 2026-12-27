import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { listAdminOrgPositions, listMediaOptions, listOrgGroupKeys } from '@/lib/data';
import { StrukturClient } from './struktur-client';
import { PageHeader } from '../ui';

export const metadata: Metadata = { title: 'Struktur Organisasi', robots: { index: false, follow: false } };

export default async function StrukturPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  await searchParams;
  const [positions, groups, media] = await Promise.all([listAdminOrgPositions(), listOrgGroupKeys(), listMediaOptions()]);
  return (
    <>
      <PageHeader
        eyebrow="Organisasi"
        title="Struktur organisasi"
        description="Atur kelompok, jabatan, nama, avatar, dan urutan sesuai tampilan publik."
      />
      <section aria-labelledby="structure-heading" className="mt-6 min-w-0">
        <StrukturClient
          positions={positions.map((p) => ({ ...p, avatar_url: p.avatar_url ? String(p.avatar_url) : null }))}
          groups={groups}
          media={media.map((m) => ({ filename: m.filename, original_name: m.original_name }))}
        />
      </section>
    </>
  );
}
