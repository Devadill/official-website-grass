import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { searchAdminContents } from '@/lib/data';
import { formatDateTimeRange } from '@/lib/format';
import { PageHeader } from '../ui';

export const metadata: Metadata = { title: 'Pencarian Admin', robots: { index: false, follow: false } };

const GROUPS = [
  'articles', 'inventory', 'members', 'attendance', 'activities', 'galleries', 'media', 'positions',
] as const;

export default async function AdminSearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireUser();
  const params = await searchParams;
  const query = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim().slice(0, 100) ?? '';
  const results = query ? await searchAdminContents(query) : null;
  const total = results ? GROUPS.reduce((sum, key) => sum + results[key].length, 0) : 0;
  return <>
    <PageHeader eyebrow="Administrasi" title="Pencarian global" description="Cari artikel, inventaris dan obat, anggota, presensi, agenda, galeri, media, serta struktur organisasi dari satu tempat." />
    <form method="get" role="search" className="mt-5 flex max-w-2xl gap-2">
      <label className="sr-only" htmlFor="admin-search">Kata kunci</label>
      <input id="admin-search" name="q" type="search" required maxLength={100} defaultValue={query} placeholder="Ketik nama, kode barang, kelas, atau lokasi…" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-4 text-sm shadow-sm" />
      <button className="btn-primary min-h-11 px-5" type="submit">Cari</button>
    </form>
    {results && <p className="mt-4 text-sm text-muted" aria-live="polite">{total} hasil teratas untuk “{query}”.</p>}
    {results && <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <ResultGroup title="Artikel" count={results.articles.length}>{results.articles.map((item) => <Link key={item.id} href={`/admin/artikel/${item.id}`} className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.title}</span><span className="ml-2 text-xs text-muted">{item.status}</span></Link>)}</ResultGroup>
      <ResultGroup title="Inventaris & obat" count={results.inventory.length}>{results.inventory.map((item) => <Link key={item.id} href={`/admin/inventaris/${item.id}`} className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.name}</span><span className="ml-2 text-xs text-muted">{item.code} · {item.kind === 'medicine' ? 'Obat' : 'Inventaris'}{item.location ? ` · ${item.location}` : ''}</span></Link>)}</ResultGroup>
      <ResultGroup title="Anggota" count={results.members.length}>{results.members.map((item) => <Link key={item.id} href="/admin/anggota" className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.name}</span><span className="ml-2 text-xs text-muted">{item.class_name} · {item.position} · {item.status === 'active' ? 'Aktif' : 'Nonaktif'}</span></Link>)}</ResultGroup>
      <ResultGroup title="Presensi" count={results.attendance.length}>{results.attendance.map((item) => <Link key={item.id} href={`/admin/presensi?month=${item.session_date.slice(0, 7)}&id=${item.id}`} className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.title}</span><span className="ml-2 text-xs text-muted">{item.session_date}{item.location ? ` · ${item.location}` : ''}</span></Link>)}</ResultGroup>
      <ResultGroup title="Agenda" count={results.activities.length}>{results.activities.map((item) => <Link key={item.id} href="/admin/agenda" className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.title}</span><span className="ml-2 text-xs text-muted">{formatDateTimeRange(item.starts_at)} · {item.published ? 'Terbit' : 'Draf'}</span></Link>)}</ResultGroup>
      <ResultGroup title="Galeri" count={results.galleries.length}>{results.galleries.map((item) => <Link key={item.id} href="/admin/galeri" className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.title}</span><span className="ml-2 text-xs text-muted">{item.published ? 'Terbit' : 'Draf'}</span></Link>)}</ResultGroup>
      <ResultGroup title="Media" count={results.media.length}>{results.media.map((item) => <Link key={item.id} href="/admin/media" className="block truncate rounded-lg px-3 py-2 hover:bg-surface">{item.original_name || item.filename}</Link>)}</ResultGroup>
      <ResultGroup title="Struktur organisasi" count={results.positions.length}>{results.positions.map((item) => <Link key={item.id} href="/admin/struktur" className="block rounded-lg px-3 py-2 hover:bg-surface"><span className="font-semibold">{item.name}</span><span className="ml-2 text-xs text-muted">{item.title}</span></Link>)}</ResultGroup>
    </div>}
    {results && total === 0 && <p className="mt-5 rounded-xl border border-line bg-white p-5 text-sm text-muted">Tidak ada hasil yang cocok.</p>}
  </>;
}

function ResultGroup({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-line bg-white p-4 shadow-sm"><h2 className="mb-2 font-display font-bold">{title} <span className="text-xs font-normal text-muted">({count})</span></h2>{count ? <div className="divide-y divide-line/70">{children}</div> : <p className="px-3 py-2 text-sm text-muted">Tidak ada hasil.</p>}</section>;
}
