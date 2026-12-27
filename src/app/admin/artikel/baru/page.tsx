import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { listMediaOptions } from '@/lib/data';
import { ArticleForm } from '../../editors';
import { PageHeader } from '../../ui';

export const metadata: Metadata = { title: 'Artikel Baru', robots: { index: false } };

export default async function ArtikelBaru() {
  await requireUser();
  const media = await listMediaOptions();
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
          title="Artikel baru"
          description="Isi konten, lalu atur publikasi dan metadata artikel."
        />
      </div>
      <ArticleForm initial={{}} media={media} />
    </>
  );
}
