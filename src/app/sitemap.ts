import type { MetadataRoute } from 'next';
import { query } from '@/lib/db';
import { getSiteBaseUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteBaseUrl();
  const articles = await query<{ slug: string; updated_at: Date }>(
    "SELECT slug, updated_at FROM articles WHERE status IN ('published', 'scheduled') AND published_at <= NOW() ORDER BY published_at DESC LIMIT 5000",
  );
  const galleries = await query<{ slug: string; updated_at: Date }>(
    'SELECT slug, updated_at FROM galleries WHERE published = 1 ORDER BY event_date DESC LIMIT 1000',
  );
  const staticPages = ['', '/sejarah', '/filosofi', '/struktur', '/artikel', '/kegiatan', '/privasi'];
  return [
    ...staticPages.map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly' as const })),
    ...articles.map((a) => ({
      url: `${base}/artikel/${a.slug}`,
      lastModified: a.updated_at,
      changeFrequency: 'monthly' as const,
    })),
    ...galleries.map((g) => ({
      url: `${base}/kegiatan/${g.slug}`,
      lastModified: g.updated_at,
      changeFrequency: 'monthly' as const,
    })),
  ];
}
