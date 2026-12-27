import type { Metadata } from 'next';
import Link from 'next/link';
import { requireSuperadmin } from '@/lib/session';
import { loadBackups } from '../backup-actions';
import { BackupForm } from './backup-form';
import { Icon } from '@/components/icons';
import { EmptyState, PageHeader, Panel, TableShell, Td, Th } from '../ui';

export const metadata: Metadata = { title: 'Backup Database', robots: { index: false, follow: false } };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function BackupPage() {
  await requireSuperadmin();
  const backups = await loadBackups();
  return (
    <>
      <Link
        href="/admin/pengaturan"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-muted transition hover:bg-white hover:text-primary-dark"
      >
        ← Kembali ke pengaturan
      </Link>
      <div className="mt-2">
        <PageHeader
          eyebrow="Pemeliharaan"
          title="Backup database"
          description="Buat salinan SQL tabel konten dan unduh berkasnya. Backup manual, belum terjadwal otomatis."
          icon="database"
        />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Buat backup" description="Dump SQL tabel konten disimpan di direktori backup yang dikonfigurasi (BACKUP_DIR).">
          <BackupForm />
        </Panel>
        <Panel title="Ringkasan" description="Status penyimpanan backup.">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-grass-200 to-grass-100 text-forest-900 ring-1 ring-grass-300/60">
              <Icon name="database" className="h-6 w-6" />
            </span>
            <div>
              <p className="font-display text-3xl font-extrabold leading-none tracking-tight text-ink">{backups.length}</p>
              <p className="mt-1 text-xs text-muted">berkas backup tersimpan</p>
            </div>
          </div>
          <p className="mt-4 rounded-xl bg-surface/70 px-3 py-2.5 text-[11px] leading-5 text-muted">
            Tabel sesi dan rate limit tidak disertakan dalam backup.
          </p>
        </Panel>
      </div>

      <section className="mt-6" aria-labelledby="backup-list-heading">
        <div className="mb-3 flex items-center justify-between gap-3 px-1">
          <h2 id="backup-list-heading" className="font-display text-[15px] font-bold text-ink">Berkas backup terbaru</h2>
          <span className="text-xs text-muted">{backups.length} berkas</span>
        </div>
        {backups.length ? (
          <TableShell label="Daftar berkas backup" minWidth="min-w-[560px]">
            <caption className="sr-only">Daftar berkas backup</caption>
            <thead>
              <tr>
                <Th>Berkas</Th>
                <Th>Ukuran</Th>
                <Th>Dibuat</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {backups.map((backup) => (
                <tr key={backup.filename} className="transition-colors hover:bg-surface/50">
                  <Td className="break-all font-mono text-xs text-ink">
                    <span className="inline-flex items-center gap-2">
                      <Icon name="folder" className="h-3.5 w-3.5 shrink-0 text-primary/50" />
                      {backup.filename}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{formatSize(backup.size)}</Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{backup.createdAt.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</Td>
                  <Td>
                    <div className="flex justify-end">
                      <a
                        href={`/admin/backup/${backup.filename}`}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-primary-dark transition hover:bg-primary-soft"
                      >
                        <Icon name="download" className="h-3.5 w-3.5" />
                        Unduh
                      </a>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : (
          <EmptyState icon="database" title="Belum ada berkas backup" description="Buat backup pertama menggunakan tombol di atas." />
        )}
      </section>
    </>
  );
}
