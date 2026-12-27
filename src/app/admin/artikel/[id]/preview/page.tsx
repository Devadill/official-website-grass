import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getArticleById, formatDate } from '@/lib/data';
import { renderContent } from '@/lib/sanitize';
import { safeImageSrc } from '@/lib/urls';
import { Icon } from '@/components/icons';
import { ScheduledCountdown } from './scheduled-countdown';

export const metadata: Metadata = { title: 'Pratinjau Artikel', robots: { index: false, follow: false } };

export default async function ArtikelPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const numericId = Number.parseInt(id, 10);
  if (!Number.isInteger(numericId) || String(numericId) !== id) notFound();
  const article = await getArticleById(numericId);
  if (!article) notFound();
  const featuredImage = safeImageSrc(article.featured_image);
  const safeContent = renderContent(article.content ?? '');
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/admin/artikel/${article.id}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-bold text-primary-dark shadow-sm transition hover:bg-primary-soft"
        >
          ← Kembali ke editor
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 ring-1 ring-inset ring-amber-200/70">
          <Icon name="eye" className="h-3.5 w-3.5" />
          Pratinjau privat · tidak tampil di situs publik
        </span>
      </div>
      <article className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_24px_60px_-32px_rgba(38,56,44,0.3)]">
        {article.status === 'scheduled' && article.published_at && <ScheduledCountdown target={article.published_at.toISOString()} />}
        {featuredImage && (
          <div className="bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featuredImage} alt="" className="max-h-[28rem] w-full object-cover" />
          </div>
        )}
        <div className="p-5 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            {article.category || 'Artikel'} · {article.status === 'published' ? 'Terbit' : article.status === 'scheduled' ? 'Terbit nanti' : 'Draf'}
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{article.title}</h1>
          {article.published_at && <p className="mt-3 text-sm text-muted">{formatDate(article.published_at)}</p>}
          {article.excerpt && <p className="mt-5 border-l-4 border-primary/30 pl-4 text-lg leading-7 text-slate-600">{article.excerpt}</p>}
          <div className="prose prose-slate mt-8 max-w-none prose-headings:font-display prose-headings:font-bold prose-headings:text-ink prose-p:leading-8 prose-p:text-ink/80 prose-a:text-primary prose-img:rounded-2xl" dangerouslySetInnerHTML={{ __html: safeContent }} />
        </div>
      </article>
    </>
  );
}
