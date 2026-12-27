import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getArticleById, listMediaOptions } from '@/lib/data';
import { toJakartaInput } from '@/lib/format';
import { ArticleForm } from '../../editors';
import { PageHeader } from '../../ui';

export const metadata: Metadata = { title: 'Edit Artikel', robots: { index: false } };

export default async function EditArtikel({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const numId = Number.parseInt(id, 10);
  if (!Number.isSafeInteger(numId) || String(numId) !== id) notFound();
  const [article, media] = await Promise.all([getArticleById(numId), listMediaOptions()]);
  if (!article) notFound();
  return (
    <>
      <Link
        href="/admin/artikel"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-muted transition hover:bg-white hover:text-primary-dark"
      >
        ← Kembali ke artikel
      </Link>
      <div className="mt-2">
        <PageHeader
          eyebrow="Pusat konten"
          title="Edit artikel"
          description="Perbarui isi, status publikasi, dan informasi pendukung artikel."
          actions={
            <div className="flex gap-2">
              <Link href={`/admin/artikel/${article.id}/revisi`} className="btn-secondary min-h-10 px-4 py-2 text-sm">Riwayat revisi</Link>
              <Link href={`/admin/artikel/${article.id}/preview`} className="btn-secondary min-h-10 px-4 py-2 text-sm">Pratinjau</Link>
            </div>
          }
        />
      </div>
      <ArticleForm
        media={media}
        initial={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          content: article.content ?? '',
          category: article.category,
          tags: article.tags,
          status: article.status,
          featured_image: article.featured_image,
          published_at: toJakartaInput(article.published_at),
        }}
      />
    </>
  );
}
