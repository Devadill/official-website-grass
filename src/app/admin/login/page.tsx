import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/session';
import { LoginForm } from '../forms';
import { Icon } from '@/components/icons';

export const metadata: Metadata = { title: 'Login Admin', robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSessionUser()) redirect('/admin');
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-forest-950 px-4 py-10 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-grass-400/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-[26rem] w-[26rem] rounded-full bg-primary/25 blur-3xl" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #8FD46A 1px, transparent 1px), linear-gradient(to bottom, #8FD46A 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative w-full max-w-[26rem]">
        <div className="text-center">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-white shadow-[0_20px_50px_-16px_rgba(0,0,0,0.7)] ring-1 ring-white/30">
            <Image src="/logo-pmr-square.webp" alt="Logo GRASS PMR Wira" width={64} height={64} priority unoptimized className="h-16 w-16 object-contain" />
          </span>
          <p className="mt-6 font-display text-sm font-extrabold uppercase tracking-[0.28em] text-grass-300">GRASS</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white">Ruang Pengelola</h1>
          <p className="mt-2 text-sm leading-6 text-white/45">Masuk untuk mengelola konten situs PMR Wira SMK Negeri 2 Banyumas.</p>
        </div>

        <div className="mt-7 rounded-3xl border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur-xl">
          <div className="rounded-[1.15rem] bg-white p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)] sm:p-6">
            <LoginForm />
          </div>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[11px] text-white/35">
          <Icon name="shield" className="h-3.5 w-3.5" />
          Akses ini hanya untuk pengelola situs.
        </p>
      </div>
    </div>
  );
}
