import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { formatDate, listAdminArticles } from '@/lib/data';
import { Icon } from '@/components/icons';
import { ConfirmDeleteArticleForm, PublishNowForm } from '../editors';
import { ActionLink, Badge, EmptyState, Notice, PageHeader, PaginationBar, TableShell, Td, Th, Toolbar, type Tone } from '../ui';

export const metadata: Metadata = { title: 'Artikel', robots: { index: false, follow: false } };

type SearchParams = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

const statusMeta: Record<string, { label: string; tone: Tone }> = {
  published: { label: 'Terbit', tone: 'success' },
  scheduled: { label: 'Terjadwal', tone: 'warning' },
  draft: { label: 'Draf', tone: 'neutral' },
};

const field = 'mt-1.5 min-h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink shadow-sm';
const labelCls = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';

export default async function ArtikelAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireUser();
  const sp = await searchParams;
  const q = one(sp.q)?.trim() ?? '';
  const status = one(sp.status) ?? '';
  const category = one(sp.category) ?? '';
  const requestedPage = Number.parseInt(one(sp.page) ?? '1', 10);
  const result = await listAdminArticles({ q, status, category, page: Number.isFinite(requestedPage) ? requestedPage : 1, perPage: 12 });
  const filtered = Boolean(q || status || category);

  function pageHref(page: number) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    params.set('page', String(page));
    return `/admin/artikel?${params.toString()}`;
  }

  return (
    <>
      <PageHeader
        eyebrow="Pusat konten"
        title="Artikel"
        description="Tinjau status, jadwal terbit, dan kelola seluruh tulisan PMR Wira."
        actions={<div className="flex flex-wrap gap-2">
          <Link href="/admin/artikel/komentar" className="btn-secondary min-h-10 px-4 py-2 text-sm">Moderasi komentar</Link>
          <Link href="/admin/artikel/baru" className="btn-primary min-h-10 px-4 py-2 text-sm">
            <Icon name="plus" className="h-4 w-4" />
            Artikel baru
          </Link>
        </div>}
      />

      <div className="mt-5 space-y-2">
        {sp.saved && <Notice>Artikel tersimpan.</Notice>}
        {sp.deleted && <Notice>Artikel dihapus.</Notice>}
        {sp.published && <Notice>Artikel diterbitkan sekarang.</Notice>}
      </div>

      <Toolbar className="mt-5">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1fr)_11rem_13rem_auto] xl:items-end">
          <div>
            <label htmlFor="article-q" className={labelCls}>Cari artikel</label>
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/60" />
              <input id="article-q" name="q" type="search" defaultValue={q} placeholder="Judul, slug, atau ringkasan…" className={`${field} pl-9`} />
            </div>
          </div>
          <div>
            <label htmlFor="article-status" className={labelCls}>Status</label>
            <select id="article-status" name="status" defaultValue={status} className={field}>
              <option value="">Semua status</option>
              <option value="draft">Draf</option>
              <option value="published">Terbit</option>
              <option value="scheduled">Terbit nanti</option>
            </select>
          </div>
          <div>
            <label htmlFor="article-category" className={labelCls}>Kategori</label>
            <select id="article-category" name="category" defaultValue={category} className={field}>
              <option value="">Semua kategori</option>
              {result.categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary min-h-10 px-4 py-2 text-sm">
              <Icon name="filter" className="h-4 w-4" />
              Terapkan
            </button>
            {filtered && (
              <Link href="/admin/artikel" className="inline-flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-muted transition hover:bg-surface">
                Reset
              </Link>
            )}
          </div>
        </form>
      </Toolbar>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs text-muted">
          <span className="font-bold text-ink">{result.total.toLocaleString('id-ID')}</span> artikel
          {filtered ? ' cocok dengan filter' : ' total'}
        </p>
        {filtered && <Badge tone="info">Filter aktif</Badge>}
      </div>

      {result.rows.length ? (
        <div className="mt-2">
          <TableShell label="Daftar artikel; geser secara horizontal untuk melihat semua kolom" minWidth="min-w-[900px]">
            <caption className="sr-only">Daftar artikel</caption>
            <thead>
              <tr>
                <Th>Judul</Th>
                <Th>Kategori</Th>
                <Th>Status</Th>
                <Th>Terbit</Th>
                <Th className="text-right">Dilihat</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((article) => {
                const meta = statusMeta[article.status] ?? { label: article.status, tone: 'neutral' as Tone };
                return (
                  <tr key={article.id} className="group transition-colors hover:bg-surface/50">
                    <Td className="max-w-[340px]">
                      <Link href={`/admin/artikel/${article.id}`} className="block truncate font-semibold leading-5 text-ink transition hover:text-primary-dark">
                        {article.title}
                      </Link>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-muted/70">/artikel/{article.slug}</span>
                    </Td>
                    <Td className="text-muted">{article.category || '—'}</Td>
                    <Td><Badge tone={meta.tone} dot>{meta.label}</Badge></Td>
                    <Td className="whitespace-nowrap text-xs text-muted">{formatDate(article.published_at) || '—'}</Td>
                    <Td className="text-right font-mono text-xs text-muted">{article.view_count.toLocaleString('id-ID')}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-0.5">
                        <ActionLink href={`/admin/artikel/${article.id}`} icon="edit" tone="primary">Edit</ActionLink>
                        <ActionLink href={`/admin/artikel/${article.id}/preview`} icon="eye">Pratinjau</ActionLink>
                        {article.status === 'scheduled' && <PublishNowForm id={article.id} title={article.title} />}
                        <ConfirmDeleteArticleForm id={article.id} title={article.title} />
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        </div>
      ) : (
        <div className="mt-2">
          <EmptyState
            icon="article"
            title={filtered ? 'Tidak ada artikel yang cocok' : 'Belum ada artikel'}
            description={filtered ? 'Coba ubah kata kunci atau reset filter untuk melihat semua artikel.' : 'Mulai dengan menulis artikel pertama untuk situs PMR Wira.'}
            action={
              filtered ? (
                <Link href="/admin/artikel" className="btn-secondary min-h-9 px-4 py-2 text-xs">Reset filter</Link>
              ) : (
                <Link href="/admin/artikel/baru" className="btn-primary min-h-9 px-4 py-2 text-xs">
                  <Icon name="plus" className="h-3.5 w-3.5" />
                  Artikel baru
                </Link>
              )
            }
          />
        </div>
      )}

      <PaginationBar page={result.page} pages={result.pages} total={result.total} unit="artikel" href={pageHref} />
    </>
  );
}
