import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Check-in Berhasil', robots: { index: false, follow: false } };

export default function CheckinSuccessPage() {
  return <main className="mx-auto grid min-h-screen max-w-xl place-items-center px-4 py-10"><section className="w-full rounded-2xl border border-line bg-white p-6 text-center shadow-sm"><span aria-hidden="true" className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-grass-50 text-2xl text-grass-800">✓</span><h1 className="mt-4 font-display text-xl font-extrabold text-ink">Check-in tercatat</h1><p className="mt-2 text-sm leading-6 text-muted">Presensi Anda sudah tersimpan. Jika salah memilih nama, segera lapor admin kegiatan.</p></section></main>;
}
