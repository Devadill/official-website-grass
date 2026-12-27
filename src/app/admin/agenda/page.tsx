import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { listAdminActivities, listPublishedGalleryOptions } from '@/lib/data';
import { AgendaClient } from './agenda-client';
import { PageHeader } from '../ui';

export const metadata: Metadata = { title: 'Agenda Kegiatan', robots: { index: false, follow: false } };

export default async function AgendaPage() {
  await requireUser();
  const [activities, galleries] = await Promise.all([listAdminActivities(), listPublishedGalleryOptions()]);
  return (
    <>
      <PageHeader
        eyebrow="Kegiatan"
        title="Agenda kegiatan"
        description="Jadwalkan kegiatan mendatang. Agenda terbit yang belum berakhir tampil di halaman Kegiatan publik."
      />
      <section aria-labelledby="agenda-heading" className="mt-6 min-w-0">
        <AgendaClient
          galleries={galleries.map(({ id, title }) => ({ id, title }))}
          activities={activities.map((activity) => ({
            id: activity.id,
            title: activity.title,
            summary: activity.summary,
            location: activity.location,
            starts_at: new Date(activity.starts_at).toISOString(),
            ends_at: activity.ends_at ? new Date(activity.ends_at).toISOString() : null,
            published: Number(activity.published),
            gallery_id: activity.gallery_id,
          }))}
        />
      </section>
    </>
  );
}
