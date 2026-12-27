import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import { requireUser } from '@/lib/session';
import { PageHeader, Panel } from '../ui';

export const metadata: Metadata = { title: 'Kredit Pembuat', robots: { index: false } };

export default async function CreatorCreditPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Kredit pembuat"
        description="Apresiasi untuk sosok di balik pengembangan website PMR Wira GRASS SMK Negeri 2 Banyumas."
        icon="profile"
      />

      <div className="mt-6 max-w-3xl">
        <Panel>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Image
              src="/vadyl-dwiananta-prima.jpeg"
              alt="Foto profil Vadyl Dwiananta Prima"
              width={112}
              height={112}
              className="h-24 w-24 shrink-0 rounded-2xl object-cover object-center ring-1 ring-grass-200/70"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Developer utama</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">Vadyl Dwiananta Prima</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Alumni angkatan 2024/2025 yang menjabat sebagai Ketua Umum pada masa tersebut, sekaligus developer utama aplikasi ini.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="https://www.instagram.com/vaadyl/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:border-primary/30 hover:bg-primary-soft hover:text-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Icon name="instagram" className="h-4 w-4" />
                  Instagram
                  <Icon name="external" className="h-3.5 w-3.5 text-muted" />
                </Link>
                <Link
                  href="https://github.com/Devadill"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:border-primary/30 hover:bg-primary-soft hover:text-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  GitHub
                  <Icon name="external" className="h-3.5 w-3.5 text-muted" />
                </Link>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
