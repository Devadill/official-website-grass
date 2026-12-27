'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/icons';

const links = [
  { href: '/', label: 'Beranda', icon: 'home' as const },
  { href: '/sejarah', label: 'Sejarah', icon: 'history' as const },
  { href: '/filosofi', label: 'Filosofi', icon: 'heart' as const },
  { href: '/struktur', label: 'Struktur', icon: 'people' as const },
  { href: '/artikel', label: 'Artikel', icon: 'article' as const },
  { href: '/kegiatan', label: 'Kegiatan', icon: 'calendar' as const },
];

function Brand() {
  return (
    <Link
      href="/"
      className="group flex shrink-0 items-center gap-2.5"
      aria-label="PMR Wira SMK Negeri 2 Banyumas, beranda"
    >
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white shadow-[0_4px_14px_rgba(47,77,57,0.12)] ring-1 ring-[#E2EAE2] transition duration-200 group-hover:-rotate-3 group-hover:scale-105 sm:h-16 sm:w-16">
        <Image
          src="/logo-pmr-square.webp"
          alt=""
          width={56}
          height={56}
          priority
          unoptimized
          className="h-12 w-12 object-contain sm:h-14 sm:w-14"
        />
      </span>
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-lg font-extrabold uppercase tracking-tight text-ink sm:text-xl">
          GRASS
        </span>
        <span className="mt-1.5 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.08em] text-muted sm:text-[10px] sm:tracking-[0.1em]">
          SMK Negeri 2 Banyumas
        </span>
      </span>
    </Link>
  );
}

function NavigationLinks({ mobile, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  return links.map((item) => (
    <Link
      key={item.label}
      href={item.href}
      onClick={onNavigate}
      className={
        mobile
          ? 'inline-flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-primary-soft hover:text-primary-dark'
          : 'inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-primary-soft hover:text-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary xl:justify-start'
      }
    >
      <Icon name={item.icon} className="h-4 w-4 shrink-0 text-primary/70" />
      <span>{item.label}</span>
    </Link>
  ));
}

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      className="relative z-40 border-b border-line/80 bg-white/95 shadow-[0_8px_24px_rgba(47,77,57,0.07)] backdrop-blur-xl lg:sticky lg:top-0"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setMobileMenuOpen(false);
      }}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:gap-5 lg:px-8">
        <Brand />
        <button
          type="button"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-white text-primary-dark shadow-sm transition hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
          aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="h-5 w-5" />
        </button>
        <nav aria-label="Navigasi utama" className="ml-auto hidden items-center gap-1 lg:flex">
          <NavigationLinks />
        </nav>
        <Link
          href="/admin/login"
          className="hidden min-h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:inline-flex"
        >
          <Icon name="login" className="h-4 w-4" />
          <span>Masuk</span>
        </Link>
      </div>
      <div
        id="mobile-navigation"
        aria-hidden={!mobileMenuOpen}
        className={
          mobileMenuOpen
            ? 'absolute inset-x-3 top-full z-50 mt-2 rounded-2xl border border-line bg-white p-2 shadow-[0_16px_40px_rgba(47,77,57,0.16)] sm:inset-x-6 lg:hidden'
            : 'hidden lg:hidden'
        }
      >
        <nav aria-label="Navigasi mobile" className="grid gap-1">
          <NavigationLinks mobile onNavigate={() => setMobileMenuOpen(false)} />
          <Link
            href="/admin/login"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-1 inline-flex min-h-11 items-center gap-3 rounded-xl bg-primary px-3 py-2 text-sm font-bold text-white transition hover:bg-primary-dark"
          >
            <Icon name="login" className="h-4 w-4 shrink-0" />
            <span>Masuk</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
