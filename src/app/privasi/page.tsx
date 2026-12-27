import type { Metadata } from 'next';
import { Breadcrumbs, Hero, Section } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description: 'Kebijakan privasi dan penggunaan data pada situs PMR Wira.',
};

export default function PrivasiPage() {
  return (
    <>
      <Breadcrumbs items={[{ href: '/', label: 'Beranda' }, { label: 'Kebijakan Privasi' }]} />
      <Hero title="Kebijakan Privasi" text="Bagaimana kami menangani data pengunjung." />
      <Section>
        <div className="prose prose-slate max-w-3xl">
          <h2>Data yang kami kumpulkan</h2>
          <p>Kami mencatat jumlah kunjungan per halaman, jenis perangkat (desktop, tablet, atau mobile), dan domain asal rujukan. Alamat IP tidak disimpan dalam bentuk asli; kami hanya menyimpan hasil hash satu arah yang di-salt setiap hari.</p>
          <h2>Cookie</h2>
          <p>Kami hanya menggunakan cookie yang diperlukan. Pengelola situs menggunakan cookie sesi untuk login ke halaman admin.</p>
          <h2>Retensi</h2>
          <p>Data kunjungan dihapus secara berkala setelah 90 hari.</p>
          <h2>Kontak</h2>
          <p>Pertanyaan terkait privasi dapat disampaikan melalui kontak yang tercantum di halaman utama.</p>
        </div>
      </Section>
    </>
  );
}
