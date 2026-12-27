import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { dashboardStats, formatDate, listAllArticles, topArticles, viewsPerDay } from '@/lib/data';
import { Icon } from '@/components/icons';
import { TopArticles, ViewsChart } from './analytics';
import { Badge, EmptyState, PageHeader, Panel, StatCard, type Tone } from './ui';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } };

const todayLabel = () =>
  new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

const statusMeta: Record<string, { label: string; tone: Tone }> = {
  published: { label: 'Terbit', tone: 'success' },
  scheduled: { label: 'Terjadwal', tone: 'warning' },
  draft: { label: 'Draf', tone: 'neutral' },
};

const quickActions = [
  { href: '/admin/artikel/baru', label: 'Tulis artikel', hint: 'Buat tulisan baru', icon: 'edit' as const },
  { href: '/admin/media', label: 'Unggah media', hint: 'Tambah gambar', icon: 'upload' as const },
  { href: '/admin/agenda', label: 'Atur agenda', hint: 'Jadwalkan kegiatan', icon: 'calendar' as const },
  { href: '/admin/galeri', label: 'Buat album', hint: 'Dokumentasi foto', icon: 'grid' as const },
];

export default async function AdminDashboard() {
  const user = await requireUser();
  const [stats, articles, views, top] = await Promise.all([dashboardStats(), listAllArticles(), viewsPerDay(30), topArticles(5)]);
  const drafts = Math.max(0, stats.articles - stats.published - stats.scheduled);
  const totalViews = views.reduce((sum, point) => sum + point.views, 0);
  const last7 = views.slice(-7).reduce((sum, point) => sum + point.views, 0);
  const prev7 = views.slice(-14, -7).reduce((sum, point) => sum + point.views, 0);
  const delta = prev7 > 0 ? Math.round(((last7 - prev7) / prev7) * 100) : last7 > 0 ? 100 : 0;

  return (
    <>
      <PageHeader
        eyebrow={todayLabel()}
        title={`Selamat datang, ${user.username}`}
        description="Ringkasan performa konten, kunjungan situs, dan aktivitas pengelolaan PMR GRASS."
        actions={
          <>
            <Link href="/admin/agenda" className="btn-secondary min-h-10 px-4 py-2 text-sm">
              <Icon name="calendar" className="h-4 w-4" />
              Agenda
            </Link>
            <Link href="/admin/artikel/baru" className="btn-primary min-h-10 px-4 py-2 text-sm">
              <Icon name="plus" className="h-4 w-4" />
              Artikel baru
            </Link>
          </>
        }
      />

      <section aria-label="Statistik situs" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total artikel" value={stats.articles} hint={`${drafts} draf menunggu`} icon="article" href="/admin/artikel" />
        <StatCard label="Terbit" value={stats.published} hint={`${stats.scheduled} terjadwal`} icon="check" href="/admin/artikel?status=published" />
        <StatCard label="Media" value={stats.media} hint="berkas tersimpan" icon="image" href="/admin/media" />
        <StatCard label="Kunjungan 30 hari" value={stats.views30d} hint="halaman dilihat" icon="chart" tone="accent" />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Kunjungan 30 hari"
          description="Jumlah halaman dilihat per hari, termasuk hari tanpa kunjungan."
          action={<Badge tone="info">Harian</Badge>}
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-grass-50 px-2.5 py-1 text-[11px] font-bold text-grass-800 ring-1 ring-inset ring-grass-200/70">
              <Icon name={delta >= 0 ? 'chart' : 'history'} className="h-3 w-3" />
              {delta >= 0 ? '+' : ''}
              {delta}% vs 7 hari sebelumnya
            </span>
            <span className="text-xs text-muted">
              {last7.toLocaleString('id-ID')} kunjungan minggu ini · total {totalViews.toLocaleString('id-ID')}
            </span>
          </div>
          <ViewsChart data={views} />
        </Panel>

        <Panel title="Top artikel" description="Lima artikel terpopuler berdasarkan jumlah dibaca.">
          <TopArticles articles={top} />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Artikel terbaru"
          description="Lima tulisan terakhir dan status publikasinya."
          action={
            <Link
              href="/admin/artikel"
              className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-primary-dark transition hover:bg-primary-soft"
            >
              Semua <Icon name="arrow" className="h-3.5 w-3.5" />
            </Link>
          }
          bodyClassName="px-2 py-2 sm:px-3"
        >
          {articles.length ? (
            <ul className="divide-y divide-line/60">
              {articles.slice(0, 5).map((article) => {
                const meta = statusMeta[article.status] ?? { label: article.status, tone: 'neutral' as Tone };
                return (
                  <li key={article.id}>
                    <Link
                      href={`/admin/artikel/${article.id}`}
                      className="group flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-surface/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-8 w-1 shrink-0 rounded-full ${article.status === 'published' ? 'bg-grass-400' : article.status === 'scheduled' ? 'bg-amber-300' : 'bg-slate-200'}`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink transition group-hover:text-primary-dark">
                          {article.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted">
                          {article.category || 'Tanpa kategori'} · {formatDate(article.published_at) || 'Belum terbit'}
                        </span>
                      </span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <Icon name="arrow" className="hidden h-4 w-4 shrink-0 text-muted/40 transition group-hover:translate-x-0.5 group-hover:text-primary sm:block" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-3">
              <EmptyState
                icon="article"
                title="Belum ada artikel"
                description="Mulai dengan menulis artikel pertama untuk situs PMR GRASS."
                action={
                  <Link href="/admin/artikel/baru" className="btn-primary min-h-9 px-4 py-2 text-xs">
                    <Icon name="plus" className="h-3.5 w-3.5" />
                    Tulis artikel
                  </Link>
                }
              />
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="Aksi cepat" description="Pintasan pekerjaan yang sering dipakai." bodyClassName="p-2.5">
            <div className="grid gap-1">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-surface/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-dark transition group-hover:bg-primary group-hover:text-white">
                    <Icon name={action.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{action.label}</span>
                    <span className="block text-[11px] text-muted">{action.hint}</span>
                  </span>
                  <Icon name="arrow" className="h-4 w-4 shrink-0 text-muted/30 transition group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              ))}
            </div>
          </Panel>

          <Panel title="Agenda mendatang" description="Kegiatan terbit yang belum berakhir.">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-grass-200 to-grass-100 text-forest-900 ring-1 ring-grass-300/60">
                <Icon name="calendar" className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-3xl font-extrabold leading-none tracking-tight text-ink">{stats.upcomingActivities}</p>
                <p className="mt-1 text-xs text-muted">kegiatan aktif</p>
              </div>
            </div>
            <Link
              href="/admin/agenda"
              className="mt-4 flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-xs font-bold text-primary-dark transition hover:border-primary/40 hover:bg-primary-soft"
            >
              Kelola agenda <Icon name="arrow" className="h-3.5 w-3.5" />
            </Link>
          </Panel>
        </div>
      </div>
    </>
  );
}
