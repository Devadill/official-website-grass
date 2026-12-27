'use client';

import { useEffect, useRef, useState } from 'react';
import { useDialogFocus } from '@/components/dialog-focus';

export function GalleryLightbox({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(active !== null, () => setActive(null), dialogRef);

  useEffect(() => {
    if (active === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') setActive((index) => index === null ? null : (index + 1) % photos.length);
      if (event.key === 'ArrowLeft') setActive((index) => index === null ? null : (index - 1 + photos.length) % photos.length);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, photos.length]);

  function thumbnail(photo: string) {
    return photo.startsWith('/media/') ? `${photo}?size=thumb` : photo;
  }

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, index) => (
          <li key={`${photo}-${index}`} className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_8px_24px_rgba(47,77,57,0.05)]">
            <button type="button" onClick={() => setActive(index)} aria-label={`Perbesar foto ${index + 1} dari album ${title}`} className="block w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumbnail(photo)} alt={`Foto ${index + 1} dari album ${title}`} loading="lazy" className="aspect-[4/3] w-full object-cover transition hover:scale-[1.02]" />
            </button>
          </li>
        ))}
      </ul>
      {active !== null && (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={`Foto ${active + 1} dari ${photos.length}`} tabIndex={-1} className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4" onClick={() => setActive(null)}>
          <button type="button" onClick={() => setActive(null)} aria-label="Tutup foto" className="absolute right-4 top-4 rounded-full bg-white/10 px-4 py-2 text-white">Tutup ×</button>
          <button type="button" aria-label="Foto sebelumnya" onClick={(event) => { event.stopPropagation(); setActive((active - 1 + photos.length) % photos.length); }} className="absolute left-3 rounded-full bg-white/10 px-4 py-3 text-2xl text-white sm:left-8">‹</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[active]} alt={`Foto ${active + 1} dari album ${title}`} onClick={(event) => event.stopPropagation()} className="max-h-[85vh] max-w-[85vw] object-contain" />
          <button type="button" aria-label="Foto berikutnya" onClick={(event) => { event.stopPropagation(); setActive((active + 1) % photos.length); }} className="absolute right-3 rounded-full bg-white/10 px-4 py-3 text-2xl text-white sm:right-8">›</button>
          <p className="absolute bottom-4 text-sm text-white" aria-live="polite">{active + 1} / {photos.length}</p>
        </div>
      )}
    </>
  );
}
