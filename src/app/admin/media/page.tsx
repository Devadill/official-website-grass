import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { formatDate, listAdminMedia } from '@/lib/data';
import { UploadForm } from '../editors';
import { deleteMediaAction } from '../content-actions';
import { Icon } from '@/components/icons';
import { CopyPathButton } from '../feature-widgets';
import { Badge, EmptyState, Notice, PageHeader, Panel } from '../ui';

export const metadata: Metadata = { title: 'Media', robots: { index: false } };

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? '';
  const items = await listAdminMedia(q);
  const used = items.filter((item) => item.inUse).length;

  return (
    <>
      <PageHeader
        eyebrow="Pustaka visual"
        title="Media"
        description="Unggah dan kelola gambar yang digunakan dalam artikel, struktur, maupun galeri situs."
        actions={
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-muted shadow-sm">
            <Icon name="image" className="h-4 w-4 text-primary/70" />
            {items.length} file · {used} dipakai
          </span>
        }
      />

      <div className="mt-5 space-y-2">
        {sp.inuse && <Notice kind="warning">Gambar masih dipakai artikel atau galeri, tidak bisa dihapus.</Notice>}
        {sp.deleted && <Notice>Gambar dihapus.</Notice>}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Unggah gambar baru" description="Format JPEG, PNG, atau WebP dengan ukuran maksimal 5 MB.">
          <UploadForm />
        </Panel>

        <Panel title="Cari media" description="Temukan berkas berdasarkan nama.">
          <form method="get" className="space-y-3">
            <div>
              <label htmlFor="media-search" className="block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80">Kata kunci</label>
              <div className="relative mt-1.5">
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/60" />
                <input
                  id="media-search"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder="Nama file…"
                  className="min-h-10 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-sm text-ink shadow-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary min-h-10 flex-1 px-4 py-2 text-sm">Cari</button>
              {q && (
                <Link href="/admin/media" className="inline-flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-muted transition hover:bg-surface">
                  Reset
                </Link>
              )}
            </div>
          </form>
        </Panel>
      </div>

      {items.length ? (
        <section className="mt-6" aria-label="Daftar media">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="font-display text-[15px] font-bold text-ink">Pustaka media</h2>
            <span className="text-xs text-muted">{items.length} file{q ? ' ditemukan' : ''}</span>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {items.map((m) => (
              <li
                key={m.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-18px_rgba(38,56,44,0.18)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(38,56,44,0.28)]"
              >
                <div className="relative overflow-hidden bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/media/${m.filename}?size=thumb`}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-2.5 top-2.5">
                    <Badge tone={m.inUse ? 'success' : 'neutral'} dot>
                      {typeof m.usageCount === 'number' ? `${m.usageCount} pakai` : m.inUse ? 'Dipakai' : 'Belum dipakai'}
                    </Badge>
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3.5">
                  <p className="truncate text-sm font-bold text-ink" title={m.original_name || m.filename}>
                    {m.original_name || m.filename}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    {m.width}×{m.height} px · {Math.round(m.size / 1024)} KB · {formatDate(m.created_at)}
                  </p>
                  <div className="mt-3 rounded-lg border border-line/70 bg-surface/60 p-2">
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted/70">Path media</p>
                    <code className="mt-1 block select-all break-all font-mono text-[11px] leading-4 text-ink" title={`/media/${m.filename}`}>
                      /media/{m.filename}
                    </code>
                    <CopyPathButton path={`/media/${m.filename}`} />
                  </div>
                  <form action={deleteMediaAction} className="mt-auto border-t border-line/60 pt-2.5">
                    <input type="hidden" name="id" value={m.id} />
                    <button
                      type="submit"
                      aria-label={`Hapus media ${m.original_name || m.filename}`}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                      Hapus media
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="mt-6">
          <EmptyState
            icon="image"
            title={q ? 'Media tidak ditemukan' : 'Belum ada media'}
            description={q ? 'Coba kata kunci lain atau reset pencarian.' : 'Gunakan formulir di atas untuk mengunggah gambar pertama.'}
            action={q ? <Link href="/admin/media" className="btn-secondary min-h-9 px-4 py-2 text-xs">Reset pencarian</Link> : undefined}
          />
        </div>
      )}
    </>
  );
}