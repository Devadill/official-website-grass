import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs, Empty } from '@/components/ui';
import { Icon } from '@/components/icons';
import { getPublishedGallery } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { safeImageSrc } from '@/lib/urls';
import { GalleryLightbox } from './gallery-lightbox';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const SLUG_RE = /^[a-z0-9-]{1,255}$/;

async function load(params: Props['params']) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return null;
  return getPublishedGallery(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const gallery = await load(params);
  if (!gallery) return { title: 'Album tidak ditemukan' };
  return {
    title: gallery.title,
    description: `Album foto kegiatan ${gallery.title} PMR Wira SMK Negeri 2 Banyumas.`,
    alternates: { canonical: `/kegiatan/${gallery.slug}` },
  };
}

export default async function GalleryDetailPage({ params }: Props) {
  const gallery = await load(params);
  if (!gallery) notFound();
  const photos = gallery.photos.map((photo) => safeImageSrc(photo)).filter((photo): photo is string => photo !== null);

  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { href: '/kegiatan', label: 'Kegiatan' }, { label: gallery.title }]} />

      <section className="relative isolate mt-5 overflow-hidden border-y border-primary/10 bg-gradient-to-br from-primary-soft via-[#F8FAF7] to-[#FFFCF8]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border-[44px] border-primary/5" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-dark shadow-sm">
            <Icon name="image" className="h-4 w-4 text-primary" />
            Album kegiatan
          </p>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">{gallery.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {gallery.event_date && <span>{formatDate(gallery.event_date)}</span>}
            <span>{photos.length} foto</span>
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8" aria-label="Foto album">
        {photos.length ? (
          <GalleryLightbox photos={photos} title={gallery.title} />
        ) : (
          <Empty text="Album ini belum memiliki foto." />
        )}

        <div className="mt-10 border-t border-line/70 pt-6">
          <Link href="/kegiatan" className="inline-flex items-center gap-2 text-sm font-bold text-primary transition hover:gap-3">
            <span aria-hidden="true">←</span> Semua kegiatan
          </Link>
        </div>
      </section>
    </>
  );
}
