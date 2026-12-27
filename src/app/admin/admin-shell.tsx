'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { logoutAction } from './actions';

type NavItem = { href: string; label: string; icon: IconName; superadmin?: boolean };
type NavGroup = { label: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [{ href: '/admin', label: 'Dashboard', icon: 'dashboard' }],
  },
  {
    label: 'Konten',
    items: [
      { href: '/admin/artikel', label: 'Artikel', icon: 'article' },
      { href: '/admin/artikel/komentar', label: 'Komentar artikel', icon: 'article' },
      { href: '/admin/pencarian', label: 'Pencarian global', icon: 'search' },
      { href: '/admin/media', label: 'Media', icon: 'image' },
    ],
  },
  {
    label: 'Organisasi',
    items: [
      { href: '/admin/anggota', label: 'Anggota', icon: 'people' },
      { href: '/admin/inventaris', label: 'Inventaris & Obat', icon: 'database' },
      { href: '/admin/agenda', label: 'Agenda', icon: 'calendar', superadmin: false },
      { href: '/admin/presensi', label: 'Presensi Kegiatan', icon: 'check', superadmin: false },
      { href: '/admin/galeri', label: 'Galeri', icon: 'grid', superadmin: false },
      { href: '/admin/struktur', label: 'Struktur', icon: 'profile' },
    ],
  },
  {
    label: 'Sistem',
    items: [
      { href: '/admin/pengaturan', label: 'Pengaturan', icon: 'settings' },
      { href: '/admin/password', label: 'Password', icon: 'key' },
      { href: '/admin/akun', label: 'Akun admin', icon: 'shield', superadmin: true },
      { href: '/admin/audit', label: 'Audit log', icon: 'history', superadmin: true },
      { href: '/admin/backup', label: 'Backup', icon: 'database', superadmin: true },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/artikel': 'Artikel',
  '/admin/artikel/komentar': 'Moderasi komentar',
  '/admin/pencarian': 'Pencarian global',
  '/admin/artikel/baru': 'Artikel baru',
  '/admin/media': 'Media',
  '/admin/agenda': 'Agenda kegiatan',
  '/admin/presensi': 'Presensi kegiatan',
  '/admin/galeri': 'Galeri kegiatan',
  '/admin/anggota': 'Anggota',
  '/admin/inventaris': 'Inventaris & Obat',
  '/admin/struktur': 'Struktur organisasi',
  '/admin/pengaturan': 'Pengaturan situs',
  '/admin/password': 'Ganti password',
  '/admin/akun': 'Akun admin',
  '/admin/audit': 'Audit log',
  '/admin/backup': 'Backup database',
  '/admin/kredit': 'Kredit pembuat',
};

function pageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  const match = Object.keys(PAGE_TITLES)
    .filter((key) => key !== '/admin' && pathname.startsWith(`${key}/`))
    .sort((a, b) => b.length - a.length)[0];
  return match ? PAGE_TITLES[match] : 'Dashboard';
}

function matchesPath(pathname: string, href: string): boolean {
  return href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`);
}

function isActive(pathname: string, href: string): boolean {
  if (!matchesPath(pathname, href)) return false;

  const hasMoreSpecificMatch = NAV.some((group) =>
    group.items.some((item) =>
      item.href.startsWith(`${href}/`) && matchesPath(pathname, item.href),
    ),
  );
  return !hasMoreSpecificMatch;
}

function Brand() {
  return (
    <Link
      href="/admin"
      className="group flex items-center gap-3 rounded-2xl p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-grass-400"
      aria-label="GRASS, ruang pengelola"
    >
      <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-[0_10px_28px_-8px_rgba(0,0,0,0.55)] ring-1 ring-white/25 transition duration-300 group-hover:-rotate-3 group-hover:scale-105">
        <Image
          src="/logo-pmr-square.webp"
          alt=""
          width={44}
          height={44}
          priority
          unoptimized
          className="h-10 w-10 object-contain"
        />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[15px] font-extrabold uppercase tracking-[0.16em] text-white">GRASS</span>
        <span className="mt-1 block truncate text-[11px] font-medium tracking-wide text-white/45">Ruang Pengelola</span>
      </span>
    </Link>
  );
}

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex min-h-10 items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-400 ${
        active
          ? 'bg-grass-400/[0.14] text-white'
          : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-grass-400 transition-opacity duration-200 ${
          active ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <span
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition duration-200 ${
          active
            ? 'bg-grass-400 text-forest-900 shadow-[0_4px_12px_-2px_rgba(143,212,106,0.5)]'
            : 'bg-white/[0.05] text-white/55 group-hover:bg-white/[0.09] group-hover:text-grass-300'
        }`}
      >
        <Icon name={item.icon} className="h-4 w-4" />
      </span>
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarContent({
  role,
  username,
  pathname,
  onNavigate,
}: {
  role: string;
  username: string;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-4 pt-4">
        <Brand />
      </div>

      <nav aria-label="Navigasi admin" className="admin-scroll flex-1 space-y-4 overflow-y-auto px-3 pb-3">
        {NAV.map((group) => {
          const items = group.items.filter((item) => !item.superadmin || role === 'superadmin');
          if (!items.length) return null;
          return (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/25">{group.label}</p>
              <div className="space-y-0.5">
                {items.map((item) => (
                  <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] p-2 ring-1 ring-white/[0.06]">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-grass-400 font-display text-xs font-extrabold text-forest-900">
            {username.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-white">{username}</p>
            <p className="text-[10px] text-white/40">{role === 'superadmin' ? 'Superadmin' : 'Admin'}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Keluar dari akun"
              title="Keluar"
              className="grid h-7 w-7 place-items-center rounded-lg text-white/45 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-400"
            >
              <Icon name="logout" className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
        <Link
          href="/"
          className="mt-1.5 flex min-h-8 items-center gap-2 rounded-lg px-2.5 text-[11px] font-semibold text-white/40 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-400"
        >
          <Icon name="external" className="h-3 w-3" />
          Lihat situs
        </Link>
      </div>
    </div>
  );
}

export function AdminShell({ role, username, children }: { role: string; username: string; children: ReactNode }) {
  const pathname = usePathname() ?? '/admin';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const title = pageTitle(pathname);
  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17.5rem] lg:block">
        <div className="relative h-full overflow-hidden bg-gradient-to-b from-forest-900 via-forest-900 to-forest-950">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-grass-400/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="relative h-full">
            <SidebarContent role={role} username={username} pathname={pathname} />
          </div>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-forest-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi admin"
            className="relative h-full w-[17.5rem] max-w-[85vw] overflow-hidden bg-gradient-to-b from-forest-900 to-forest-950 shadow-[0_24px_64px_rgba(7,19,12,0.5)] animate-[modal-in_.18s_ease-out]"
          >
            <SidebarContent role={role} username={username} pathname={pathname} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-[17.5rem]">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={open}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-sm transition hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-muted/60 sm:block">Ruang Pengelola</p>
              <p className="truncate font-display text-sm font-bold text-ink sm:mt-0.5">{title}</p>
            </div>

            <form method="get" action="/admin/pencarian" role="search" className="hidden min-w-0 max-w-xs flex-1 items-center gap-2 sm:flex">
              <label className="sr-only" htmlFor="header-search">Cari di admin</label>
              <input
                id="header-search"
                name="q"
                type="search"
                maxLength={100}
                placeholder="Cari cepat…"
                className="min-h-10 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-sm shadow-sm"
              />
            </form>

            <Link
              href="/admin/pencarian"
              aria-label="Buka pencarian global"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-sm transition hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:hidden"
            >
              <Icon name="search" className="h-4 w-4" />
            </Link>

            <span className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-muted shadow-sm xl:inline-flex">
              <Icon name="calendar" className="h-3.5 w-3.5 text-primary/70" />
              {today}
            </span>

            <Link
              href="/admin/artikel/baru"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-sm font-bold text-white shadow-[0_6px_18px_-6px_rgba(82,118,95,0.7)] transition hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Icon name="plus" className="h-4 w-4" />
              <span className="hidden sm:inline">Artikel baru</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
        <footer className="mx-auto w-full max-w-[1440px] px-4 pb-6 text-center sm:px-6 lg:px-8">
          <Link
            href="/admin/kredit"
            className="text-[11px] text-muted/65 transition hover:text-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Dibuat dengan 💚 oleh Vadyl untuk GRASS
          </Link>
        </footer>
      </div>
    </div>
  );
}
