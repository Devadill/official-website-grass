import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArticleCard, Breadcrumbs, Empty, Pagination, Section } from '@/components/ui';
import { Icon } from '@/components/icons';
import { listCategories, listPublishedArticles } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Artikel',
  description: 'Kumpulan artikel dan berita PMR Wira SMK Negeri 2 Banyumas.',
};

export const dynamic = 'force-dynamic';

const PER_PAGE = 9;

function FilterChip({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
        active
          ? 'border-primary bg-primary text-white shadow-sm'
          : 'border-line bg-white text-muted hover:border-primary/40 hover:text-primary-dark'
      }`}
    >
      {children}
    </Link>
  );
}

export default async function ArtikelPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 100);
  const kategori = (sp.kategori ?? '').trim().slice(0, 50);
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);

  const [result, categories] = await Promise.all([
    listPublishedArticles({ q, category: kategori, page, perPage: PER_PAGE }),
    listCategories(),
  ]);

  const params: Record<string, string> = {};
  if (q) params.q = q;
  if (kategori) params.kategori = kategori;

  const chipHref = (category: string) => {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (category) qs.set('kategori', category);
    const s = qs.toString();
    return s ? `/artikel?${s}` : '/artikel';
  };

  const showFeature = !q && !kategori && result.page === 1 && result.rows.length > 3;

  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { label: 'Artikel' }]} />

      <section className="relative isolate mt-5 overflow-hidden bg-[#F8F3ED]">
        <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full border-[44px] border-[#D99D85]/[0.12]" />
        <div className="pointer-events-none absolute -bottom-28 right-[30%] h-64 w-64 rounded-full bg-[#DCE9DF] blur-3xl" />
        <div className="mx-auto max-w-6xl px-4 pb-9 pt-6 sm:px-6 sm:pb-11 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Jurnal &amp; Cerita</p>
          <div className="mt-3 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div>
              <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">Artikel</h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-muted sm:text-base">Cerita, kegiatan, dan pengetahuan kesehatan dari PMR Wira.</p>
            </div>
            <dl className="flex shrink-0 items-center gap-6 sm:gap-8">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Artikel</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold leading-none text-ink">{result.total}</dd>
              </div>
              <span aria-hidden="true" className="h-9 w-px bg-line" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Kategori</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold leading-none text-ink">{categories.length}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <Section>
        <form
          method="get"
          role="search"
          aria-label="Cari dan filter artikel"
          className="rounded-2xl border border-line/80 bg-white p-4 shadow-[0_6px_20px_rgba(47,77,57,0.04)] sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Icon name="spark" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
              <label className="sr-only" htmlFor="q">Cari artikel</label>
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Cari judul atau ringkasan…"
                maxLength={100}
                className="w-full rounded-full border border-line bg-white py-3 pl-11 pr-4 text-sm"
              />
            </div>
            {kategori && <input type="hidden" name="kategori" value={kategori} />}
            <button type="submit" className="btn-primary rounded-full px-6">
              <Icon name="article" className="h-4 w-4" />
              Cari
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Kategori</span>
            <FilterChip href={chipHref('')} active={!kategori}>Semua</FilterChip>
            {categories.map((c) => (
              <FilterChip key={c} href={chipHref(c)} active={kategori === c}>{c}</FilterChip>
            ))}
          </div>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-3">
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">{result.total}</span> artikel ditemukan
            {kategori && <> dalam <span className="font-semibold text-ink">{kategori}</span></>}
            {q && <> untuk &ldquo;<span className="font-semibold text-ink">{q}</span>&rdquo;</>}
          </p>
          {(q || kategori) && (
            <Link href="/artikel" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-primary-dark">
              <Icon name="close" className="h-4 w-4" /> Hapus filter
            </Link>
          )}
        </div>

        <div className="mt-8">
          {result.rows.length ? (
            showFeature ? (
              <div className="space-y-5 sm:space-y-6">
                <ArticleCard article={result.rows[0]} variant="featured" />
                <div className="grid gap-4 sm:grid-cols-2">
                  {result.rows.slice(1, 3).map((a) => <ArticleCard key={a.id} article={a} variant="compact" />)}
                </div>
                {result.rows.length > 3 && (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {result.rows.slice(3).map((a) => <ArticleCard key={a.id} article={a} />)}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {result.rows.map((a) => <ArticleCard key={a.id} article={a} />)}
              </div>
            )
          ) : <Empty text="Tidak ada artikel yang sesuai." />}
        </div>

        <Pagination page={result.page} pages={result.pages} basePath="/artikel" params={params} />
      </Section>
    </>
  );
}
