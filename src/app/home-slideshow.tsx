'use client';

import { useState } from 'react';

export function HomeSlideshow({ images }: { images: string[] }) {
  const [active, setActive] = useState(0);
  if (!images.length) return null;

  const move = (offset: number) => setActive((current) => (current + offset + images.length) % images.length);

  return (
    <section aria-label="Slideshow foto kegiatan" className="overflow-hidden rounded-2xl border border-line/70 bg-white p-2 shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[active]}
        alt={`Foto kegiatan ${active + 1} dari ${images.length}`}
        width={1200}
        height={675}
        fetchPriority={active === 0 ? 'high' : undefined}
        loading={active === 0 ? 'eager' : 'lazy'}
        className="aspect-[16/9] w-full rounded-xl object-cover"
      />
      {images.length > 1 && (
        <div className="flex items-center justify-between gap-3 px-1 pt-2">
          <button type="button" onClick={() => move(-1)} aria-label="Foto sebelumnya" className="btn-secondary min-h-10 px-3 py-2 text-xs">
            Sebelumnya
          </button>
          <p aria-live="polite" className="text-xs font-semibold text-muted">Foto {active + 1} dari {images.length}</p>
          <button type="button" onClick={() => move(1)} aria-label="Foto berikutnya" className="btn-secondary min-h-10 px-3 py-2 text-xs">
            Berikutnya
          </button>
        </div>
      )}
    </section>
  );
}
