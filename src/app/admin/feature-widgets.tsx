'use client';

import { useState } from 'react';

type MediaItem = { filename: string; original_name?: string | null };
const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';

export function CopyPathButton({ path }: { path: string }) {
  const [message, setMessage] = useState('');
  async function copyPath() {
    try {
      await navigator.clipboard.writeText(path);
      setMessage('Path berhasil disalin.');
    } catch {
      setMessage('Clipboard tidak tersedia. Pilih path di atas untuk menyalin secara manual.');
    }
  }
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={copyPath}
        className="inline-flex min-h-7 items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-[10px] font-bold text-primary-dark transition hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Salin path
      </button>
      <span className="text-[10px] text-muted" role="status" aria-live="polite">{message}</span>
    </div>
  );
}

export function MediaPicker({ id, label: text, value, media, onChange }: {
  id: string;
  label: string;
  value: string;
  media: MediaItem[];
  onChange: (value: string) => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = media.filter((item) => `${item.original_name ?? ''} ${item.filename}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div>
      <label htmlFor={id} className={label}>{text}</label>
      <label htmlFor={`${id}-search`} className="sr-only">Cari media</label>
      <input
        id={`${id}-search`}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari media…"
        className={input}
      />
      <select id={id} name={id} value={value} onChange={(event) => onChange(event.target.value)} className={input}>
        <option value="">— Tanpa gambar —</option>
        {value && !filtered.some((item) => `/media/${item.filename}` === value) && <option value={value}>Gambar yang sedang dipilih</option>}
        {filtered.map((item) => {
          const path = `/media/${item.filename}`;
          return <option key={item.filename} value={path}>{item.original_name || item.filename}</option>;
        })}
      </select>
      {value && (
        <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-line bg-surface/60 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Pratinjau gambar pilihan" className="h-14 w-20 rounded-lg object-cover ring-1 ring-line" />
          <code className="break-all font-mono text-[10px] leading-4 text-muted">{value}</code>
        </div>
      )}
    </div>
  );
}

export function MediaPathAppender({ id, label: text, value, media, onChange }: {
  id: string;
  label: string;
  value: string;
  media: MediaItem[];
  onChange: (value: string) => void;
}) {
  const [selected, setSelected] = useState('');
  const selectedItem = media.find((item) => `/media/${item.filename}` === selected);
  const currentPaths = value.split(/\r?\n/).map((path) => path.trim()).filter((path) => path.startsWith('/media/'));
  function append() {
    if (!selected) return;
    const paths = value.split(/\r?\n/).map((path) => path.trim()).filter(Boolean);
    if (!paths.includes(selected)) onChange([...paths, selected].join('\n'));
  }
  return (
    <div>
      <label htmlFor={id} className={label}>{text}</label>
      <textarea id={id} name={id} rows={id === 'home_gallery' ? 6 : 4} value={value} onChange={(event) => onChange(event.target.value)} className={`${input} font-mono text-xs leading-5`} />
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`${id}-media`}>Pilih media untuk ditambahkan ke {text}</label>
        <select id={`${id}-media`} value={selected} onChange={(event) => setSelected(event.target.value)} className={`${input} mt-0 min-w-0 flex-1`}>
          <option value="">Pilih media yang sudah diunggah…</option>
          {media.map((item) => <option key={item.filename} value={`/media/${item.filename}`}>{item.original_name || item.filename}</option>)}
        </select>
        <button
          type="button"
          onClick={append}
          disabled={!selected}
          className="min-h-10 rounded-xl border border-line bg-white px-4 text-xs font-bold text-primary-dark transition hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Tambahkan
        </button>
      </div>
      {selected && selectedItem && (
        <div className="mt-2 flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={selected} alt={`Pratinjau ${selectedItem.original_name || selectedItem.filename}`} className="h-12 w-16 rounded-lg object-cover ring-1 ring-line" />
          <span className="break-all font-mono text-[10px] text-muted">{selected}</span>
        </div>
      )}
      {currentPaths.length > 0 && (
        <div className="mt-3" aria-label="Pratinjau gambar tersimpan">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-muted/70">Pratinjau gambar terpilih</p>
          <ul className="flex flex-wrap gap-2">
            {currentPaths.map((path, index) => (
              <li key={`${path}-${index}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={path} alt={`Pratinjau gambar ${index + 1}`} className="h-14 w-20 rounded-lg border border-line object-cover" />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-1.5 text-[11px] leading-5 text-muted">Satu path /media/… per baris. Nilai yang sudah ada tetap dipertahankan.</p>
    </div>
  );
}
