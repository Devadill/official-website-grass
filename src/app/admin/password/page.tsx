import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { PasswordForm } from '../forms';
import { Icon } from '@/components/icons';
import { Notice, PageHeader, Panel } from '../ui';

export const metadata: Metadata = { title: 'Ganti Password', robots: { index: false } };

export default async function PasswordPage() {
  const user = await requireUser({ allowPending: true });
  return (
    <>
      <PageHeader
        eyebrow="Keamanan akun"
        title="Ganti password"
        description="Perbarui kata sandi akun untuk menjaga keamanan akses pengelola."
        icon="key"
      />
      {user.must_change_password === 1 && (
        <div className="mt-5">
          <Notice kind="warning">Anda wajib mengganti password sementara sebelum melanjutkan.</Notice>
        </div>
      )}
      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Formulir password" description="Gunakan minimal 12 karakter dengan kombinasi huruf, angka, dan simbol.">
          <PasswordForm />
        </Panel>
        <Panel title="Tips keamanan" description="Kebiasaan baik untuk menjaga akun pengelola.">
          <ul className="space-y-3 text-xs leading-5 text-muted">
            {[
              'Gunakan password unik yang tidak dipakai di layanan lain.',
              'Hindari berbagi akun; buat akun terpisah untuk setiap pengelola.',
              'Ganti password sementara segera setelah login pertama.',
              'Keluar dari perangkat bersama setelah selesai mengelola situs.',
            ].map((tip) => (
              <li key={tip} className="flex gap-2.5">
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-grass-100 text-grass-700">
                  <Icon name="check" className="h-2.5 w-2.5" />
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
