export default function AdminLoading() {
  return (
    <div role="status" aria-busy="true" className="space-y-4 py-4">
      <span className="sr-only">Memuat halaman admin</span>
      <div className="h-8 w-1/2 animate-pulse rounded bg-primary-soft" />
      <div className="h-28 animate-pulse rounded-xl border border-line bg-white" />
      <div className="h-48 animate-pulse rounded-xl border border-line bg-white" />
    </div>
  );
}
