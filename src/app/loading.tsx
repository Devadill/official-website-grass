export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="mx-auto min-h-[40vh] max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <span className="sr-only">Memuat halaman</span>
      <div className="h-8 w-2/3 animate-pulse rounded bg-primary-soft" />
      <div className="mt-5 h-4 max-w-xl animate-pulse rounded bg-surface" />
      <div className="mt-3 h-4 max-w-lg animate-pulse rounded bg-surface" />
    </div>
  );
}
