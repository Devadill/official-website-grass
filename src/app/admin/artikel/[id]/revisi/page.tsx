import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getArticleById, listArticleRevisions } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { PageHeader } from '../../../ui';

export const metadata: Metadata = { title: 'Riwayat Revisi Artikel', robots: { index: false, follow: false } };

export default async function ArtikelRevisiPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const numericId = Number.parseInt(id, 10);
  if (!Number.isSafeInteger(numericId) || String(numericId) !== id) notFound();
  const [article, revisions] = await Promise.all([getArticleById(numericId), listArticleRevisions(numericId)]);
  if (!article) notFound();
  return <>
    <Link href={`/admin/artikel/${numericId}`} className="text-sm font-bold text-primary">← Kembali ke editor</Link>
    <PageHeader eyebrow="Artikel" title={`Riwayat revisi: ${article.title}`} description="Snapshot perubahan tersimpan sebelum versi artikel diperbarui." />
    {revisions.length ? <ol className="mt-6 space-y-4">
      {revisions.map((revision) => <li key={revision.id} className="rounded-2xl border border-line bg-white p-5">
        <p className="text-sm font-bold text-ink">{revision.title}</p>
        <p className="mt-1 text-xs text-muted">{formatDate(revision.created_at)} · {revision.username ?? 'Admin'} · {revision.status}</p>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-primary">Lihat snapshot</summary>
          <div className="mt-3 space-y-2 text-sm">
            <p><strong>Kategori:</strong> {revision.category || '—'} · <strong>Tag:</strong> {revision.tags || '—'}</p>
            {revision.excerpt && <p>{revision.excerpt}</p>}
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-surface p-3 text-xs">{revision.content ?? ''}</pre>
          </div>
        </details>
      </li>)}
    </ol> : <p className="mt-6 rounded-xl border border-line bg-white p-5 text-sm text-muted">Belum ada revisi tersimpan. Revisi dibuat saat perubahan artikel disimpan.</p>}
  </>;
}
