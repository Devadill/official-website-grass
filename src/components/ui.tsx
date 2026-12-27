import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDate, type Article } from '@/lib/data';
import { safeImageSrc } from '@/lib/urls';
import { Icon, type IconName } from '@/components/icons';

export function Section({ title, subtitle, children, id }: { title?: string; subtitle?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
      {title && <h2 className="section-title">{title}</h2>}
      {subtitle && <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{subtitle}</p>}
      <div className={title || subtitle ? 'mt-7 sm:mt-8' : ''}>{children}</div>
    </section>
  );
}

export function Hero({ eyebrow, title, text, children, media }: { eyebrow?: string; title: string; text?: string; children?: ReactNode; media?: ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden border-y border-primary/10 bg-gradient-to-br from-primary-soft via-[#F8FAF7] to-[#FFFCF8] text-ink">
      <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[48px] border-primary/5 sm:-right-8" />
      <div className="pointer-events-none absolute -bottom-28 left-[38%] h-56 w-56 rounded-full bg-primary/5 blur-3xl" />
      <div className={`relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20 ${media ? 'lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.85fr)] lg:items-center' : ''}`}>
        <div>
          {eyebrow && (
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-dark shadow-sm">
              <Icon name="spark" className="h-4 w-4 text-primary" />
              {eyebrow}
            </p>
          )}
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">{title}</h1>
          {text && <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">{text}</p>}
          {children && <div className="mt-8">{children}</div>}
        </div>
        {media && <div className="min-w-0">{media}</div>}
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl px-4 pt-6 text-sm text-muted sm:px-6 lg:px-8">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="text-primary/50">/</span>}
            {item.href ? <Link href={item.href} className="font-medium transition hover:text-primary">{item.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type ArticleCardVariant = 'default' | 'featured' | 'compact';

const articlePlaceholders: { background: string; decoration: string; icon: IconName }[] = [
  { background: 'from-[#DCE9DF] to-[#F2F4EC]', decoration: 'bg-[#BCD0BF]', icon: 'heart' },
  { background: 'from-[#F1E9DA] to-[#F7F1E8]', decoration: 'bg-[#E5D2AF]', icon: 'hands' },
  { background: 'from-[#DCE7E3] to-[#F3F4EC]', decoration: 'bg-[#B9D2C7]', icon: 'people' },
];

function placeholderFor(article: Article) {
  return articlePlaceholders[Math.abs(article.id) % articlePlaceholders.length];
}

function ArticleMedia({
  img,
  placeholder,
  aspect,
}: {
  img: string | null;
  placeholder: (typeof articlePlaceholders)[number];
  aspect: string;
}) {
  if (img) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={img} alt="" loading="lazy" className={`${aspect} w-full object-cover transition duration-500 group-hover:scale-[1.03]`} />
    );
  }
  return (
    <div className={`relative isolate flex ${aspect} items-end overflow-hidden bg-gradient-to-br ${placeholder.background}`}>
      <span className={`pointer-events-none absolute -right-7 -top-16 h-48 w-48 rounded-full ${placeholder.decoration}`} aria-hidden="true" />
      <span className={`pointer-events-none absolute -bottom-16 left-10 h-40 w-40 rounded-full border-[24px] border-white/35`} aria-hidden="true" />
      <span className="absolute right-6 top-6 grid h-14 w-14 place-items-center rounded-2xl bg-white/75 text-primary-dark shadow-sm">
        <Icon name={placeholder.icon} className="h-7 w-7" />
      </span>
      <span className="relative m-5 inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
        <Icon name="spark" className="h-4 w-4 text-primary" />
        Cerita PMR Wira
      </span>
    </div>
  );
}

function ArticleDate({ article }: { article: Article }) {
  return (
    <time dateTime={article.published_at ? new Date(article.published_at).toISOString() : undefined}>
      {formatDate(article.published_at)}
    </time>
  );
}

export function ArticleCard({
  article,
  variant = 'default',
}: {
  article: Article;
  variant?: ArticleCardVariant;
}) {
  const img = safeImageSrc(article.featured_image);
  const placeholder = placeholderFor(article);
  const href = `/artikel/${article.slug}`;

  if (variant === 'featured') {
    return (
      <article className="group grid overflow-hidden rounded-3xl border border-line/80 bg-white shadow-[0_10px_30px_rgba(47,77,57,0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_48px_rgba(47,77,57,0.12)] lg:grid-cols-[1.1fr_1fr]">
        <div className="relative overflow-hidden lg:min-h-[340px]">
          <ArticleMedia img={img} placeholder={placeholder} aspect="aspect-[16/10] lg:absolute lg:inset-0 lg:h-full lg:w-full lg:aspect-auto" />
        </div>
        <div className="flex flex-col gap-4 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Sorotan</span>
            {article.category && <span className="rounded-full bg-[#F7EBDD] px-2.5 py-1 font-semibold text-[#94613D]">{article.category}</span>}
          </div>
          <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
            <Link href={href} className="transition-colors hover:text-primary">{article.title}</Link>
          </h3>
          {article.excerpt && <p className="line-clamp-3 text-sm leading-7 text-muted sm:text-base">{article.excerpt}</p>}
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs text-muted">
            <ArticleDate article={article} />
            <Link href={href} className="inline-flex items-center gap-2 text-sm font-bold text-primary transition group-hover:gap-3">
              Baca cerita <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="group flex items-start gap-4 rounded-2xl border border-line/80 bg-white p-3 transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_28px_rgba(47,77,57,0.09)]">
        <div className="relative w-24 shrink-0 overflow-hidden rounded-xl sm:w-28">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" loading="lazy" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
          ) : (
            <div className={`flex aspect-square w-full items-center justify-center bg-gradient-to-br ${placeholder.background} text-primary-dark`}>
              <Icon name={placeholder.icon} className="h-6 w-6" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
            {article.category && <span className="font-bold uppercase tracking-[0.14em] text-primary">{article.category}</span>}
            <ArticleDate article={article} />
          </div>
          <h3 className="font-display text-base font-bold leading-snug text-ink">
            <Link href={href} className="transition-colors hover:text-primary">{article.title}</Link>
          </h3>
          {article.excerpt && <p className="line-clamp-2 text-xs leading-6 text-muted">{article.excerpt}</p>}
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_8px_24px_rgba(47,77,57,0.05)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(47,77,57,0.11)]">
      <ArticleMedia img={img} placeholder={placeholder} aspect="aspect-[16/10]" />
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {article.category && <span className="rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary-dark">{article.category}</span>}
          <ArticleDate article={article} />
        </div>
        <h3 className="font-display text-lg font-bold leading-snug text-ink sm:text-xl">
          <Link href={href} className="transition-colors hover:text-primary">{article.title}</Link>
        </h3>
        {article.excerpt && <p className="line-clamp-3 text-sm text-muted">{article.excerpt}</p>}
        <Link href={href} className="mt-auto inline-flex items-center gap-2 pt-2 text-sm font-bold text-primary transition group-hover:gap-3">
          Baca selengkapnya <Icon name="arrow" className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

export function Pagination({ page, pages, basePath, params }: { page: number; pages: number; basePath: string; params: Record<string, string> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const qs = new URLSearchParams({ ...params, ...(p > 1 ? { page: String(p) } : {}) });
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-3 text-sm">
      {page > 1 ? <Link href={href(page - 1)} className="btn-secondary px-4 py-2"><span aria-hidden="true">←</span> Sebelumnya</Link> : <span />}
      <span className="rounded-full bg-primary-soft px-4 py-2 font-semibold text-primary-dark">Halaman {page} dari {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="btn-secondary px-4 py-2">Berikutnya <span aria-hidden="true">→</span></Link> : <span />}
    </nav>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/70 px-6 py-10 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon name="spark" className="h-6 w-6" />
      </span>
      <p className="mt-4 text-sm font-medium text-muted">{text}</p>
    </div>
  );
}
