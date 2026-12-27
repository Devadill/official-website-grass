'use client';

import { useEffect } from 'react';

export default function InventoryError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error('Gagal memuat inventaris:', error); }, [error]);
  return <section role="alert" className="space-y-4 rounded-2xl border border-red-200 bg-white p-6 text-ink">
    <h2 className="font-display text-lg font-bold">Data inventaris belum dapat ditampilkan</h2>
    <p className="text-sm">Coba lagi. Jika tetap gagal, hubungi pengelola untuk memeriksa koneksi database dan migrasi skema inventaris.</p>
    <button type="button" onClick={() => window.location.reload()} className="btn-secondary">Coba lagi</button>
  </section>;
}
