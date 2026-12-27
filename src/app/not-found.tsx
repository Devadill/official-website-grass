import Link from 'next/link';
import { Hero, Section } from '@/components/ui';

export default function NotFound() {
  return (
    <>
      <Hero eyebrow="Error 404" title="Halaman tidak ditemukan" text="Halaman yang Anda cari mungkin sudah dipindahkan atau tidak tersedia." />
      <Section>
        <Link href="/" className="btn-primary">Kembali ke Beranda</Link>
      </Section>
    </>
  );
}
