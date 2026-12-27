import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Check-in Tidak Berhasil', robots: { index: false, follow: false } };

export default async function CheckinFailurePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const rateLimited = query.reason === 'rate';
  return <main className="mx-auto grid min-h-screen max-w-xl place-items-center px-4 py-10"><section className="w-full rounded-2xl border border-line bg-white p-6 text-center shadow-sm"><h1 className="font-display text-xl font-extrabold text-ink">Check-in tidak berhasil</h1><p className="mt-2 text-sm leading-6 text-muted">{rateLimited ? 'Terlalu banyak percobaan dari perangkat ini. Tunggu 15 menit atau hubungi admin kegiatan.' : 'QR sudah kedaluwarsa, sesi ditutup, atau nama sudah pernah check-in. Minta bantuan admin jika Anda merasa ini kekeliruan.'}</p></section></main>;
}
