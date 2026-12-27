'use client';

import { useEffect, useActionState } from 'react';
import type { FormState } from './actions';
import { Alert } from '@/components/alert';
import { Icon } from '@/components/icons';
import { deleteActivityAction, saveActivityAction, toggleActivityPublishedAction } from './agenda-actions';

const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';

type Initial = {
  id: number;
  title: string;
  summary: string;
  location: string;
  starts_at: string;
  ends_at: string;
  published: number;
  gallery_id: number | null;
};

export function ActivityForm({ initial, galleries = [], onDone }: { initial?: Initial; galleries?: { id: number; title: string }[]; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveActivityAction, undefined);
  useEffect(() => { if (state?.ok) onDone?.(); }, [state, onDone]);

  return (
    <form action={action} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <div>
        <label className={label} htmlFor="activity-title">Judul kegiatan</label>
        <input id="activity-title" name="title" required minLength={3} maxLength={200} defaultValue={initial?.title} className={input} />
      </div>
      <div>
        <label className={label} htmlFor="activity-summary">Ringkasan</label>
        <textarea id="activity-summary" name="summary" rows={3} maxLength={500} defaultValue={initial?.summary} className={input} />
        <p className="mt-1.5 text-[11px] text-muted">Tampil sebagai deskripsi singkat pada kartu agenda.</p>
      </div>
      <div>
        <label className={label} htmlFor="activity-location">Lokasi</label>
        <input id="activity-location" name="location" maxLength={255} defaultValue={initial?.location} placeholder="Contoh: Aula SMK Negeri 2 Banyumas" className={input} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="activity-start">Mulai (WIB)</label>
          <input id="activity-start" name="starts_at" type="datetime-local" required defaultValue={initial?.starts_at} className={input} />
        </div>
        <div>
          <label className={label} htmlFor="activity-end">Selesai (WIB, opsional)</label>
          <input id="activity-end" name="ends_at" type="datetime-local" defaultValue={initial?.ends_at} className={input} />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="activity-gallery">Album dokumentasi (opsional)</label>
        <select id="activity-gallery" name="gallery_id" defaultValue={String(initial?.gallery_id ?? '')} className={input}>
          <option value="">Tidak ditautkan</option>
          {galleries.map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.title}</option>)}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="activity-published">Status</label>
        <select id="activity-published" name="published" defaultValue={String(initial?.published ?? 0)} className={input}>
          <option value="0">Draf — belum tampil di situs</option>
          <option value="1">Terbit — tampil di halaman Kegiatan</option>
        </select>
      </div>
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        <Icon name="check" className="h-4 w-4" />
        {pending ? 'Menyimpan…' : initial ? 'Simpan perubahan' : 'Tambah agenda'}
      </button>
    </form>
  );
}

export function DeleteActivityForm({ id, title }: { id: number; title: string }) {
  return (
    <form action={deleteActivityAction} onSubmit={(event) => {
      if (!window.confirm(`Hapus agenda “${title}”? Tindakan ini tidak dapat dibatalkan.`)) event.preventDefault();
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

export function ToggleActivityForm({ id, published, title }: { id: number; published: number; title: string }) {
  const next = published ? 'draf' : 'terbit';
  return (
    <form action={toggleActivityPublishedAction} onSubmit={(event) => {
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
