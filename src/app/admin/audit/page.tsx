import type { Metadata } from 'next';
import { requireSuperadmin } from '@/lib/session';
import { listAdminAuditLogs } from '@/lib/data';
import { Icon } from '@/components/icons';
import { EmptyState, PageHeader, PaginationBar, TableShell, Td, Th } from '../ui';

export const metadata: Metadata = { title: 'Audit Log', robots: { index: false, follow: false } };
const dateTime = (value: Date | string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value));

const actionTone = (action: string) => {
  const value = action.toLowerCase();
  if (value.includes('delete') || value.includes('hapus')) return 'text-red-700 bg-red-50 ring-red-200/70';
  if (value.includes('login') || value.includes('password')) return 'text-amber-800 bg-amber-50 ring-amber-200/70';
  if (value.includes('create') || value.includes('save') || value.includes('update')) return 'text-grass-800 bg-grass-50 ring-grass-200/70';
  return 'text-slate-600 bg-slate-100 ring-slate-200/70';
};

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireSuperadmin();
  const sp = await searchParams;
  const parsedPage = Number.parseInt(sp.page ?? '1', 10);
  const result = await listAdminAuditLogs({ page: Number.isFinite(parsedPage) ? parsedPage : 1, perPage: 25 });
  const href = (page: number) => `/admin/audit?page=${page}`;

  return (
    <>
      <PageHeader
        eyebrow="Keamanan & akuntabilitas"
        title="Audit log"
        description="Riwayat aktivitas administratif untuk peninjauan. Catatan ini memuat metadata saja, bukan isi konten atau data jaringan."
        actions={
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-muted shadow-sm">
            <Icon name="history" className="h-4 w-4 text-primary/70" />
            {result.total.toLocaleString('id-ID')} catatan
          </span>
        }
      />

      <section aria-labelledby="audit-heading" className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3 px-1">
          <h2 id="audit-heading" className="font-display text-[15px] font-bold text-ink">Aktivitas tercatat</h2>
          <span className="text-xs text-muted">Halaman {result.page} dari {result.pages}</span>
        </div>
        {result.rows.length ? (
          <TableShell label="Daftar audit log; geser untuk melihat semua kolom" minWidth="min-w-[900px]">
            <caption className="sr-only">Metadata audit log</caption>
            <thead>
              <tr>
                <Th>Waktu</Th>
                <Th>Pengguna</Th>
                <Th>Aksi</Th>
                <Th>Entitas</Th>
                <Th>Detail perubahan</Th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-surface/50">
                  <Td className="whitespace-nowrap text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="clock" className="h-3.5 w-3.5 shrink-0 text-muted/50" />
                      {dateTime(row.created_at)}
                    </span>
                  </Td>
                  <Td className="font-semibold text-ink">{row.username || '—'}</Td>
                  <Td>
                    <span className={`inline-flex rounded-md px-2 py-1 font-mono text-[11px] font-bold ring-1 ring-inset ${actionTone(row.action)}`}>
                      {row.action}
                    </span>
                  </Td>
                  <Td className="text-xs text-muted">
                    {row.entity || '—'}
                    {row.entity_id != null && <span className="ml-1 font-mono text-[10px] text-muted/70">#{row.entity_id}</span>}
                  </Td>
                  <Td className="max-w-xs break-words font-mono text-[11px] text-muted">{row.details || '—'}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : (
          <EmptyState icon="history" title="Belum ada aktivitas" description="Catatan audit akan muncul setelah ada aktivitas administratif." />
        )}
        <PaginationBar page={result.page} pages={result.pages} total={result.total} unit="catatan" href={href} />
      </section>
    </>
  );
}
