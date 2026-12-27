'use client';

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert" className="mx-auto grid min-h-[40vh] max-w-3xl content-center gap-3 px-4 py-12 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink">Halaman belum dapat dimuat</h1>
      <p className="text-sm leading-6 text-muted">Terjadi kendala saat mengambil data. Coba muat ulang halaman.</p>
      <button type="button" onClick={() => reset()} className="btn-primary min-h-11 w-fit px-4 py-2 text-sm">Coba lagi</button>
    </section>
  );
}
