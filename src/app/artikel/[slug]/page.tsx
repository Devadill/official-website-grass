import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleCard, Breadcrumbs } from '@/components/ui';
import { formatDate, getPublishedArticle, getRelatedArticles, incrementViews, listApprovedArticleComments, type Article } from '@/lib/data';
import { renderContent } from '@/lib/sanitize';
import { safeImageSrc } from '@/lib/urls';
import { Icon } from '@/components/icons';
import { ArticleCommentForm } from './comment-form';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const SLUG_RE = /^[a-z0-9-]{1,255}$/;

async function load(params: Props['params']): Promise<Article | null> {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return null;
  return getPublishedArticle(slug);
}

/** Estimasi waktu baca: strip tag HTML, hitung kata, bagi ±200 kata/menit (minimal 1 menit). */
function readingMinutes(html: string): number {
  const text = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await load(params);
  if (!article) return { title: 'Artikel tidak ditemukan' };
  return {
    title: article.title,
    description: article.excerpt || undefined,
    alternates: { canonical: `/artikel/${article.slug}` },
    openGraph: { title: article.title, description: article.excerpt, type: 'article' },
  };
}

export default async function ArtikelDetailPage({ params }: Props) {
  const article = await load(params);
  if (!article) notFound();

  await incrementViews(article.id);
  const [related, comments] = await Promise.all([
    getRelatedArticles(article.category, article.id, 3),
    listApprovedArticleComments(article.id),
  ]);
  const img = safeImageSrc(article.featured_image);
  const html = renderContent(article.content ?? '');
  const minutes = readingMinutes(html);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.published_at ? new Date(article.published_at).toISOString() : undefined,
    image: img ? [img] : undefined,
  };

  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { href: '/artikel', label: 'Artikel' }, { label: article.title }]} />

      <article>
        <header className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              {article.category && (
                <Link href={`/artikel?kategori=${encodeURIComponent(article.category)}`} className="text-primary transition hover:text-primary-dark">
                  {article.category}
                </Link>
              )}
              {article.category && <span aria-hidden="true" className="text-line">•</span>}
              <time className="font-semibold normal-case tracking-normal" dateTime={article.published_at ? new Date(article.published_at).toISOString() : undefined}>
                {formatDate(article.published_at)}
              </time>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-4xl lg:text-[2.9rem]">{article.title}</h1>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="article" className="h-4 w-4 text-primary/70" />
                {article.view_count + 1} kali dibaca
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="history" className="h-4 w-4 text-primary/70" />
                {minutes} menit baca
              </span>
            </div>
          </div>
        </header>

        {img && (
          <figure className="mx-auto mt-8 max-w-5xl px-4 sm:px-6 lg:px-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover sm:rounded-3xl" />
          </figure>
        )}

        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          {article.excerpt && (
            <p className="border-l-2 border-primary/40 pl-5 text-lg leading-8 text-ink/80 sm:text-xl sm:leading-9">{article.excerpt}</p>
          )}

          {/* Konten sudah disanitasi dengan allowlist di renderContent() */}
          <div
            className="prose prose-slate mt-8 max-w-none prose-headings:font-display prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-ink prose-p:leading-8 prose-p:text-ink/80 prose-a:text-primary prose-a:underline prose-a:decoration-primary/30 prose-a:underline-offset-2 prose-blockquote:not-italic prose-blockquote:border-l-2 prose-blockquote:border-primary prose-blockquote:bg-primary-soft/40 prose-blockquote:py-2 prose-blockquote:pr-4 prose-blockquote:text-ink/80 prose-strong:text-ink prose-img:rounded-2xl prose-li:text-ink/80"
            dangerouslySetInnerHTML={{ __html: html }}
          />

          {article.tags && (
            <ul className="mt-10 flex flex-wrap gap-2 text-xs">
              {article.tags.split(',').map((t) => t.trim()).filter(Boolean).map((t) => (
                <li key={t} className="rounded-full border border-line bg-white px-3 py-1.5 font-medium text-muted">#{t}</li>
              ))}
            </ul>
          )}

          <div className="mt-12 border-t border-line/70 pt-6">
            <Link href="/artikel" className="inline-flex items-center gap-2 text-sm font-bold text-primary transition hover:gap-3">
              <span aria-hidden="true">←</span> Semua artikel
            </Link>
          </div>
        </div>
      </article>

      <section id="komentar" aria-labelledby="article-comments-heading" className="mx-auto grid max-w-5xl gap-8 border-t border-line/70 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] lg:px-8">
        <div>
          <h2 id="article-comments-heading" className="font-display text-2xl font-extrabold tracking-tight text-ink">Komentar</h2>
          {comments.length ? (
            <ol className="mt-5 divide-y divide-line/70">
              {comments.map((comment) => (
                <li key={comment.id} className="py-4 first:pt-0">
                  <p className="text-xs font-semibold text-ink">{comment.author_name}<time className="ml-2 font-normal text-muted" dateTime={new Date(comment.created_at).toISOString()}>{formatDate(comment.created_at)}</time></p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">{comment.content}</p>
                </li>
              ))}
            </ol>
          ) : <p className="mt-3 text-sm text-muted">Belum ada komentar yang ditampilkan.</p>}
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold text-ink">Tulis komentar</h3>
          <ArticleCommentForm slug={article.slug} />
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      {related.length > 0 && (
        <section aria-labelledby="artikel-terkait" className="border-t border-line/70 bg-surface/60">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Lanjut membaca</p>
                <h2 id="artikel-terkait" className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Artikel Terkait</h2>
              </div>
              <Link href="/artikel" className="hidden items-center gap-2 text-sm font-bold text-primary transition hover:gap-3 sm:inline-flex">
                Semua artikel <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((a) => <ArticleCard key={a.id} article={a} variant="compact" />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
