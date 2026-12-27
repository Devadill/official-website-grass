import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { getSettingsRaw, listMediaOptions } from '@/lib/data';
import { SettingsForm } from './settings-form';
import { Icon } from '@/components/icons';
import { PageHeader } from '../ui';

export const metadata: Metadata = { title: 'Pengaturan', robots: { index: false } };

export default async function PengaturanPage() {
  await requireUser();
  const [raw, media] = await Promise.all([getSettingsRaw(), listMediaOptions()]);
  return (
    <>
      <PageHeader
        eyebrow="Kontrol situs"
        title="Pengaturan situs"
        description="Kelola informasi organisasi dan materi visual yang ditampilkan di situs publik."
        icon="settings"
        actions={
          <Link
            href="/admin/backup"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-primary-dark shadow-sm transition hover:border-primary/40 hover:bg-primary-soft"
          >
            <Icon name="database" className="h-4 w-4" />
            Backup database
          </Link>
        }
      />
      <SettingsForm values={raw} media={media} />
    </>
  );
}
