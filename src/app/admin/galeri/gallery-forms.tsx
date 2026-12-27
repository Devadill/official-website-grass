'use client';

import { useEffect, useActionState, useState } from 'react';
import type { FormState } from '../actions';
import { Alert } from '@/components/alert';
import { Icon } from '@/components/icons';
import { MediaPicker } from '../feature-widgets';
import { deleteGalleryAction, saveGalleryAction, toggleGalleryPublishedAction } from '../gallery-actions';

const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';

type Media = { filename: string; original_name?: string | null }[];

type Initial = {
  id: number;
  title: string;
  slug: string;
  cover: string;
  photos: string;
  event_date: string;
  published: number;
};

export function GalleryForm({ initial, media, onDone }: { initial?: Initial; media: Media; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveGalleryAction, undefined);
  useEffect(() => { if (state?.ok) onDone?.(); }, [state, onDone]);
  const [cover, setCover] = useState(initial?.cover ?? '');
  const [photos, setPhotos] = useState(initial?.photos ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));

  const photoList = photos.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  function appendPhoto(path: string) {
    if (!path || photoList.includes(path)) return;
    setPhotos([...photoList, path].join('\n'));
  }

  return (
    <form action={action} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <div>
        <label className={label} htmlFor="gallery-title">Judul album</label>
        <input
          id="gallery-title"
          name="title"
          required
          minLength={3}
          maxLength={200}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (!slugTouched) setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
          }}
          className={input}
        />
      </div>
      <div>
        <label className={label} htmlFor="gallery-slug">Slug (URL)</label>
        <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-line bg-white shadow-sm focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
          <span className="shrink-0 border-r border-line bg-surface/70 px-3 py-2.5 font-mono text-[11px] text-muted">/kegiatan/</span>
          <input
            id="gallery-slug"
            name="slug"
            required
            pattern="[a-z0-9\-]{3,255}"
            maxLength={255}
            value={slug}
            onChange={(event) => { setSlugTouched(true); setSlug(event.target.value); }}
            className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 font-mono text-xs text-ink shadow-none focus:ring-0"
          />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="gallery-date">Tanggal kegiatan</label>
        <input id="gallery-date" name="event_date" type="date" defaultValue={initial?.event_date} className={input} />
      </div>
      <MediaPicker id="cover" label="Sampul album (opsional)" value={cover} media={media} onChange={setCover} />
      <div>
        <label className={label} htmlFor="gallery-photos">Foto album</label>
        <textarea id="gallery-photos" name="photos" rows={6} value={photos} onChange={(event) => setPhotos(event.target.value)} className={`${input} font-mono text-xs leading-5`} />
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="gallery-photo-picker">Pilih media untuk ditambahkan</label>
          <select
            id="gallery-photo-picker"
            defaultValue=""
            onChange={(event) => { appendPhoto(event.target.value); event.target.value = ''; }}
            className={`${input} mt-0 min-w-0 flex-1`}
          >
            <option value="">Pilih media yang sudah diunggah…</option>
            {media.map((item) => <option key={item.filename} value={`/media/${item.filename}`}>{item.original_name || item.filename}</option>)}
          </select>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">Satu path /media/… per baris, maksimal 60 foto. Sampul memakai foto pertama bila kosong.</p>
        {photoList.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Pratinjau foto album">
            {photoList.map((path, index) => (
              <li key={`${path}-${index}`} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={path.startsWith('/media/') ? `${path}?size=thumb` : path} alt={`Pratinjau foto ${index + 1}`} className="h-16 w-24 rounded-lg border border-line object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-ink/70 p-1">
                  <button type="button" disabled={index === 0} onClick={() => {
                    const reordered = [...photoList];
                    [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
                    setPhotos(reordered.join('\n'));
                  }} aria-label={`Pindahkan foto ${index + 1} ke atas`} className="rounded px-1 text-xs text-white disabled:opacity-40">↑</button>
                  <button type="button" disabled={index === photoList.length - 1} onClick={() => {
                    const reordered = [...photoList];
                    [reordered[index + 1], reordered[index]] = [reordered[index], reordered[index + 1]];
                    setPhotos(reordered.join('\n'));
                  }} aria-label={`Pindahkan foto ${index + 1} ke bawah`} className="rounded px-1 text-xs text-white disabled:opacity-40">↓</button>
                </div>
                <button
                  type="button"
                  onClick={() => setPhotos(photoList.filter((_, i) => i !== index).join('\n'))}
                  aria-label={`Hapus foto ${index + 1}`}
                  className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white text-red-700 shadow ring-1 ring-line transition hover:bg-red-50"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <label className={label} htmlFor="gallery-published">Status</label>
        <select id="gallery-published" name="published" defaultValue={String(initial?.published ?? 0)} className={input}>
          <option value="0">Draf — belum tampil di situs</option>
          <option value="1">Terbit — tampil di halaman Kegiatan</option>
        </select>
      </div>
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        <Icon name="check" className="h-4 w-4" />
        {pending ? 'Menyimpan…' : initial ? 'Simpan perubahan' : 'Tambah album'}
      </button>
    </form>
  );
}

export function DeleteGalleryForm({ id, title }: { id: number; title: string }) {
  return (
    <form action={deleteGalleryAction} onSubmit={(event) => {
      if (!window.confirm(`Hapus album “${title}”? Tindakan ini tidak dapat dibatalkan.`)) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
      >
        <Icon name="trash" className="h-3.5 w-3.5" />
        Hapus
      </button>
    </form>
  );
}

export function ToggleGalleryForm({ id, published, title }: { id: number; published: number; title: string }) {
  const next = published ? 'draf' : 'terbit';
  return (
    <form action={toggleGalleryPublishedAction} onSubmit={(event) => {
      if (!window.confirm(`Ubah “${title}” menjadi ${next}?`)) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-slate-600 transition hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Icon name={published ? 'close' : 'upload'} className="h-3.5 w-3.5" />
        {published ? 'Jadikan draf' : 'Terbitkan'}
      </button>
    </form>
  );
}
