import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs, Empty, Section } from '@/components/ui';
import { Icon } from '@/components/icons';
import { listPublishedActivitiesForMonth, listPublishedGalleries, listUpcomingActivities, type Activity, type Gallery } from '@/lib/data';
import { formatDate, formatDateTimeRange, formatTime, toDateInput } from '@/lib/format';
import { safeImageSrc } from '@/lib/urls';

type SearchParams = { month?: string | string[] };

export const metadata: Metadata = {
  title: 'Kegiatan',
  description: 'Agenda kegiatan mendatang PMR Wira SMK Negeri 2 Banyumas.',
};

export const dynamic = 'force-dynamic';

function dayParts(activity: Activity) {
  const date = new Date(activity.starts_at);
  return {
    day: date.toLocaleDateString('id-ID', { day: '2-digit', timeZone: 'Asia/Jakarta' }),
    month: date.toLocaleDateString('id-ID', { month: 'short', timeZone: 'Asia/Jakarta' }).replace('.', ''),
    weekday: date.toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' }),
  };
}

function ActivityCard({ activity }: { activity: Activity }) {
  const { day, month, weekday } = dayParts(activity);
  return (
    <li className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-line/80 bg-white p-5 shadow-[0_8px_24px_rgba(47,77,57,0.05)] transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_18px_40px_rgba(47,77,57,0.11)] sm:flex-row sm:items-start sm:p-6">
      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:gap-0">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary-soft text-primary-dark sm:h-20 sm:w-20">
          <span className="font-display text-2xl font-extrabold leading-none sm:text-3xl">{day}</span>
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] sm:text-[11px]">{month}</span>
        </div>
        <p className="text-xs font-semibold capitalize text-muted sm:mt-2">{weekday}</p>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg font-bold leading-snug text-ink sm:text-xl">{activity.title}</h3>
        {activity.summary && <p className="mt-2 text-sm leading-6 text-muted">{activity.summary}</p>}
        <dl className="mt-4 flex flex-col gap-2 text-sm text-muted sm:flex-row sm:flex-wrap sm:gap-x-5">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Waktu</dt>
            <Icon name="calendar" className="h-4 w-4 shrink-0 text-primary/70" />
            <dd>{formatDateTimeRange(activity.starts_at, activity.ends_at)}</dd>
          </div>
          {activity.location && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Lokasi</dt>
              <Icon name="pin" className="h-4 w-4 shrink-0 text-primary/70" />
              <dd className="break-words">{activity.location}</dd>
            </div>
          )}
          {activity.gallery_slug && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Dokumentasi</dt>
              <Icon name="image" className="h-4 w-4 shrink-0 text-primary/70" />
              <dd><Link className="font-semibold text-primary hover:underline" href={`/kegiatan/${activity.gallery_slug}`}>Lihat album dokumentasi{activity.gallery_title ? `: ${activity.gallery_title}` : ''}</Link></dd>
            </div>
          )}
        </dl>
      </div>
    </li>
  );
}

function GalleryCard({ gallery }: { gallery: Gallery }) {
  const coverPath = safeImageSrc(gallery.cover) ?? safeImageSrc(gallery.photos[0]);
  const cover = coverPath?.startsWith('/media/') ? `${coverPath}?size=thumb` : coverPath;
  return (
    <li className="group overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_8px_24px_rgba(47,77,57,0.05)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(47,77,57,0.11)]">
      <Link href={`/kegiatan/${gallery.slug}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <div className="relative aspect-[16/10] overflow-hidden bg-primary-soft">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
          ) : (
            <span className="grid h-full place-items-center text-primary/50"><Icon name="image" className="h-8 w-8" /></span>
          )}
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-primary-dark shadow-sm">
            {gallery.photos.length} foto
          </span>
        </div>
        <div className="p-5">
          <p className="text-xs font-semibold text-muted">{gallery.event_date ? formatDate(gallery.event_date) : 'Album kegiatan'}</p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink transition group-hover:text-primary">{gallery.title}</h3>
          <span className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary transition group-hover:gap-3">
            Lihat album <Icon name="arrow" className="h-4 w-4" />
          </span>
        </div>
      </Link>
    </li>
  );
}

export default async function KegiatanPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const requestedMonth = Array.isArray(params.month) ? params.month[0] : params.month;
  const month = requestedMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedMonth)
    ? requestedMonth
    : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit' }).format(new Date());
  const [activities, calendarActivities, galleries] = await Promise.all([
    requestedMonth ? listPublishedActivitiesForMonth(month) : listUpcomingActivities(30),
    listPublishedActivitiesForMonth(month),
    listPublishedGalleries(24),
  ]);
  const firstDay = new Date(`${month}-01T00:00:00Z`);
  const daysInMonth = new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = firstDay.getUTCDay();
  const calendar = Array.from({ length: offset + daysInMonth }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 ? day : null;
  });
  // Saat filter bulan aktif, daftar memuat agenda yang sudah lewat. Sorotan
  // "Berikutnya" hanya boleh menunjuk kegiatan yang belum berakhir.
  const now = Date.now();
  const next = activities.find((activity) => {
    const end = activity.ends_at ? new Date(activity.ends_at).getTime() : new Date(activity.starts_at).getTime();
    return end >= now;
  });

  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { label: 'Kegiatan' }]} />

      <section className="relative isolate mt-5 overflow-hidden border-y border-primary/10 bg-gradient-to-br from-primary-soft via-[#F8FAF7] to-[#FFFCF8]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border-[44px] border-primary/5" />
        <div className="pointer-events-none absolute -bottom-28 left-[35%] h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-dark shadow-sm">
            <Icon name="calendar" className="h-4 w-4 text-primary" />
            Agenda
          </p>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">Kegiatan</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Jadwal kegiatan PMR Wira yang akan datang. Lihat agenda dalam kalender bulanan dan buka album dokumentasi terkait.
          </p>
          {next && (
            <p className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-xl border border-primary/15 bg-white/85 px-4 py-3 text-sm text-ink shadow-sm">
              <span className="font-bold text-primary-dark">Berikutnya:</span>
              <span className="font-semibold">{next.title}</span>
              <span aria-hidden="true" className="text-line">•</span>
              <span className="text-muted">{formatDate(next.starts_at)} · {formatTime(next.starts_at)} WIB</span>
            </p>
          )}
        </div>
      </section>

      <Section>
        <form method="get" className="mb-5 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="activity-month" className="block text-xs font-bold text-muted">Filter bulan</label>
            <input id="activity-month" name="month" type="month" defaultValue={requestedMonth ? month : ''} className="mt-1 min-h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink" />
          </div>
          <button type="submit" className="btn-primary min-h-10 px-4 py-2 text-sm">Tampilkan</button>
          {requestedMonth && <Link href="/kegiatan" className="btn-secondary min-h-10 px-4 py-2 text-sm">Semua agenda</Link>}
        </form>
        <div className="mb-6 overflow-hidden rounded-2xl border border-line bg-white shadow-sm" aria-label={`Kalender kegiatan bulan ${month}`}>
          <h2 className="border-b border-line px-4 py-3 font-display text-sm font-bold text-ink">
            {new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(firstDay)}
          </h2>
          <div className="grid grid-cols-7 border-b border-line bg-surface/70 text-center text-[11px] font-bold text-muted">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => <div key={day} className="py-2">{day}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {calendar.map((day, index) => {
              const matches = day === null ? [] : calendarActivities.filter((activity) => Number(toDateInput(activity.starts_at).slice(8, 10)) === day);
              return <div key={index} className="min-h-20 border-b border-r border-line/70 p-1.5 sm:min-h-24 sm:p-2">
                {day !== null && <>
                  <span className="text-xs font-semibold text-muted">{day}</span>
                  <ul className="mt-1 space-y-1">
                    {matches.slice(0, 2).map((activity) => <li key={activity.id} className="truncate rounded bg-primary-soft px-1 py-0.5 text-[10px] font-semibold text-primary-dark" title={activity.title}>{activity.title}</li>)}
                    {matches.length > 2 && <li className="text-[9px] text-muted">+{matches.length - 2} lainnya</li>}
                  </ul>
                </>}
              </div>;
            })}
          </div>
        </div>
        {activities.length ? (
          <ul className="grid gap-4">
            {activities.map((activity) => <ActivityCard key={activity.id} activity={activity} />)}
          </ul>
        ) : (
          <Empty text="Belum ada agenda kegiatan mendatang." />
        )}
      </Section>

      <Section title="Album kegiatan" subtitle="Dokumentasi foto kegiatan yang sudah berlangsung.">
        {galleries.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {galleries.map((gallery) => <GalleryCard key={gallery.id} gallery={gallery} />)}
          </ul>
        ) : (
          <Empty text="Belum ada album kegiatan." />
        )}
      </Section>
    </>
  );
}
