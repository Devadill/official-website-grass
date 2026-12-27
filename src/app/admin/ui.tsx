import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/icons';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  icon,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  icon?: IconName;
}) {
  return (
    <header className="flex flex-col gap-5 border-b border-line/70 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-grass-500" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 flex items-center gap-3 font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[32px]">
          {icon && (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-dark ring-1 ring-primary/10">
              <Icon name={icon} className="h-5 w-5" />
            </span>
          )}
          <span className="min-w-0">{title}</span>
        </h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className = '',
  bodyClassName = '',
  id,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-16px_rgba(38,56,44,0.16)] ${className}`}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[15px] font-bold tracking-tight text-ink">{title}</h2>}
            {description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={bodyClassName || 'px-5 py-5 sm:px-6'}>{children}</div>
    </section>
  );
}

const TONES = {
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200/70',
  success: 'bg-grass-50 text-grass-800 ring-grass-200/70',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200/70',
  danger: 'bg-red-50 text-red-700 ring-red-200/70',
  info: 'bg-primary-soft text-primary-dark ring-primary/15',
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ tone = 'neutral', children, dot = false }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ring-1 ring-inset ${TONES[tone]}`}
    >
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: IconName;
  tone?: 'default' | 'accent';
  href?: string;
}) {
  const accent = tone === 'accent';
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${accent ? 'text-forest-900/55' : 'text-muted/80'}`}>{label}</p>
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
            accent ? 'bg-forest-900/10 text-forest-900' : 'bg-primary-soft text-primary-dark'
          }`}
        >
          <Icon name={icon} className="h-4 w-4" />
        </span>
      </div>
      <p
        className={`mt-3 font-display text-[30px] font-extrabold leading-none tracking-tight ${
          accent ? 'text-forest-950' : 'text-ink'
        }`}
      >
        {typeof value === 'number' ? value.toLocaleString('id-ID') : value}
      </p>
      {hint && <p className={`mt-2 text-xs leading-5 ${accent ? 'text-forest-900/60' : 'text-muted'}`}>{hint}</p>}
    </>
  );

  const base =
    'group relative block overflow-hidden rounded-2xl border p-4 transition duration-200 sm:p-5';
  const skin = accent
    ? 'border-grass-300/60 bg-gradient-to-br from-grass-200 via-grass-100 to-grass-50 shadow-[0_12px_32px_-16px_rgba(84,155,49,0.5)]'
    : 'border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-18px_rgba(38,56,44,0.18)]';

  if (href) {
    return (
      <Link href={href} className={`${base} ${skin} hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(38,56,44,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}>
        {inner}
      </Link>
    );
  }
  return <div className={`${base} ${skin}`}>{inner}</div>;
}

export function Toolbar({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-line/80 bg-white p-3 shadow-[0_1px_2px_rgba(38,56,44,0.04)] sm:p-4 ${className}`}>
      {children}
    </div>
  );
}

export function TableShell({
  children,
  label,
  minWidth = 'min-w-[860px]',
}: {
  children: ReactNode;
  label: string;
  minWidth?: string;
}) {
  return (
    <div
      className="overflow-x-auto rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-18px_rgba(38,56,44,0.18)]"
      role="region"
      tabIndex={0}
      aria-label={label}
    >
      <table className={`${minWidth} w-full border-collapse text-sm`}>{children}</table>
    </div>
  );
}

export function Th({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={`whitespace-nowrap border-b border-line/80 bg-surface/60 px-4 py-3 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-muted/80 ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <td className={`border-b border-line/50 px-4 py-3.5 align-middle ${className}`}>{children}</td>;
}

export function EmptyState({
  icon = 'spark',
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary ring-1 ring-primary/10">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <p className="mt-4 font-display text-sm font-bold text-ink">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Notice({ kind = 'success', children }: { kind?: 'success' | 'warning' | 'danger' | 'info'; children: ReactNode }) {
  const map = {
    success: { tone: 'border-grass-200 bg-grass-50 text-grass-900', icon: 'check' as IconName },
    warning: { tone: 'border-amber-200 bg-amber-50 text-amber-900', icon: 'clock' as IconName },
    danger: { tone: 'border-red-200 bg-red-50 text-red-800', icon: 'close' as IconName },
    info: { tone: 'border-primary/20 bg-primary-soft text-primary-dark', icon: 'spark' as IconName },
  }[kind];
  return (
    <div
      role={kind === 'danger' ? 'alert' : 'status'}
      aria-live={kind === 'danger' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${map.tone}`}
    >
      <Icon name={map.icon} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function PaginationBar({
  page,
  pages,
  total,
  unit,
  href,
}: {
  page: number;
  pages: number;
  total: number;
  unit: string;
  href: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const link = 'inline-flex min-h-9 items-center rounded-lg border border-line bg-white px-3 text-xs font-bold text-ink transition hover:border-primary/40 hover:bg-primary-soft hover:text-primary-dark';
  const disabled = 'inline-flex min-h-9 items-center rounded-lg border border-line bg-white px-3 text-xs font-bold text-muted/50';
  return (
    <nav aria-label="Navigasi halaman" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-white px-4 py-3">
      <p className="text-xs text-muted">
        Halaman <span className="font-bold text-ink">{page}</span> dari {pages} · {total.toLocaleString('id-ID')} {unit}
      </p>
      <div className="flex gap-2">
        {page > 1 ? <Link href={href(page - 1)} className={link}>← Sebelumnya</Link> : <span className={disabled}>← Sebelumnya</span>}
        {page < pages ? <Link href={href(page + 1)} className={link}>Berikutnya →</Link> : <span className={disabled}>Berikutnya →</span>}
      </div>
    </nav>
  );
}

export function ActionLink({
  href,
  icon,
  children,
  tone = 'default',
}: {
  href: string;
  icon?: IconName;
  children: ReactNode;
  tone?: 'default' | 'primary' | 'danger';
}) {
  const map = {
    default: 'text-slate-600 hover:bg-surface hover:text-ink',
    primary: 'text-primary-dark hover:bg-primary-soft',
    danger: 'text-red-700 hover:bg-red-50',
  }[tone];
  return (
    <Link
      href={href}
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${map}`}
    >
      {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
      {children}
    </Link>
  );
}
