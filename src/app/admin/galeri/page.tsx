import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { listAdminGalleries, listMediaOptions } from '@/lib/data';
import { toDateInput } from '@/lib/format';
import { GalleryClient } from './gallery-client';
import { PageHeader } from '../ui';

export const metadata: Metadata = { title: 'Galeri Kegiatan', robots: { index: false, follow: false } };

export default async function GaleriPage() {
  await requireUser();
  const [galleries, media] = await Promise.all([listAdminGalleries(), listMediaOptions()]);
  return (
    <>
      <PageHeader
        eyebrow="Kegiatan"
        title="Galeri kegiatan"
        description="Dokumentasikan kegiatan dalam album foto. Album terbit tampil di halaman Kegiatan publik."
      />
      <section aria-labelledby="galleries-heading" className="mt-6 min-w-0">
        <GalleryClient
          galleries={galleries.map((gallery) => ({
            id: gallery.id,
            title: gallery.title,
            slug: gallery.slug,
            cover: gallery.cover,
            photos: gallery.photos,
            event_date: toDateInput(gallery.event_date),
            published: Number(gallery.published),
          }))}
          media={media.map((item) => ({ filename: item.filename, original_name: item.original_name }))}
        />
      </section>
    </>
  );
}
