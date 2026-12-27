'use client';

import { useActionState, useState } from 'react';
import { deleteArticleAction, publishArticleNowAction, saveArticleAction, uploadMediaAction as uploadAction } from './content-actions';
import type { FormState } from './actions';
import { Alert } from '@/components/alert';
import { Icon } from '@/components/icons';
import { MediaPicker } from './feature-widgets';

type Initial = {
  id?: number;
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  category?: string;
  tags?: string;
  status?: string;
  featured_image?: string | null;
  published_at?: string;
};

const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';
const hint = 'mt-1.5 text-[11px] leading-5 text-muted';

function FormSection({
  title,
  description,
  icon,
  children,
  id,
}: {
  title: string;
  description?: string;
  icon: 'article' | 'settings' | 'image' | 'calendar';
  children: React.ReactNode;
  id: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-18px_rgba(38,56,44,0.18)]"
    >
      <div className="flex items-start gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-dark">
          <Icon name={icon} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="font-display text-[15px] font-bold tracking-tight text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[11px] leading-5 text-muted">{description}</p>}
        </div>
      </div>
      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">{children}</div>
    </section>
  );
}

export function ArticleForm({ initial, media }: { initial: Initial; media: { filename: string; original_name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveArticleAction, undefined);
  const [title, setTitle] = useState(initial.title ?? '');
  const [slug, setSlug] = useState(initial.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [featuredImage, setFeaturedImage] = useState(initial.featured_image ?? '');

  return (
    <form action={action} className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {state?.error && <div className="xl:col-span-2"><Alert>{state.error}</Alert></div>}

      <div className="space-y-4">
        <FormSection id="article-content-heading" title="Konten utama" description="Susun judul dan isi tulisan untuk pembaca." icon="article">
          <div>
            <label htmlFor="title" className={label}>Judul</label>
            <input
              id="title"
              name="title"
              required
              maxLength={200}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
              }}
              className={`${input} font-display text-base font-semibold`}
            />
          </div>
          <div>
            <label htmlFor="slug" className={label}>Slug (URL)</label>
            <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-line bg-white shadow-sm focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
              <span className="shrink-0 border-r border-line bg-surface/70 px-3 py-2.5 font-mono text-[11px] text-muted">/artikel/</span>
              <input
                id="slug"
                name="slug"
                maxLength={255}
                value={slug}
                onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
                pattern="[a-z0-9\-]{3,255}"
                className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 font-mono text-xs text-ink shadow-none focus:ring-0"
              />
            </div>
            <p className={hint}>Hanya huruf kecil, angka, dan tanda hubung.</p>
          </div>
          <div>
            <label htmlFor="excerpt" className={label}>Ringkasan</label>
            <textarea id="excerpt" name="excerpt" rows={3} maxLength={500} defaultValue={initial.excerpt} className={input} />
            <p className={hint}>Ringkasan singkat yang membantu pembaca memahami isi artikel.</p>
          </div>
          <div>
            <label htmlFor="content" className={label}>Konten (HTML atau teks biasa)</label>
            <textarea
              id="content"
              name="content"
              rows={18}
              maxLength={200000}
              defaultValue={initial.content}
              className={`${input} font-mono text-xs leading-6`}
            />
            <p className={hint}>
              Tag yang diizinkan: p, br, strong, em, ul, ol, li, a, h2–h4, blockquote, img, code, pre. Konten disanitasi saat disimpan.
            </p>
          </div>
        </FormSection>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-20">
        <FormSection id="publication-heading" title="Publikasi" description="Pilih status dan jadwal terbit." icon="calendar">
          <div>
            <label htmlFor="status" className={label}>Status</label>
            <select id="status" name="status" defaultValue={initial.status ?? 'draft'} className={input}>
              <option value="draft">Draf</option>
              <option value="published">Terbit</option>
              <option value="scheduled">Terbit nanti</option>
            </select>
          </div>
          <div>
            <label htmlFor="published_at" className={label}>Tanggal terbit</label>
            <input id="published_at" name="published_at" type="datetime-local" defaultValue={initial.published_at} className={input} />
            <p className={hint}>Untuk &ldquo;Terbit nanti&rdquo;, isi jadwal di masa mendatang (WIB).</p>
          </div>
        </FormSection>

        <FormSection id="metadata-heading" title="Metadata" description="Bantu pengelompokan dan tampilan." icon="settings">
          <div>
            <label htmlFor="category" className={label}>Kategori</label>
            <input id="category" name="category" maxLength={50} defaultValue={initial.category} className={input} />
          </div>
          <div>
            <label htmlFor="tags" className={label}>Tag (pisahkan dengan koma)</label>
            <input id="tags" name="tags" maxLength={500} defaultValue={initial.tags} className={input} />
          </div>
          <MediaPicker id="featured_image" label="Gambar utama" value={featuredImage} media={media} onChange={setFeaturedImage} />
        </FormSection>

        <div className="rounded-2xl border border-line/80 bg-white p-3 shadow-[0_1px_2px_rgba(38,56,44,0.04)]">
          <button type="submit" disabled={pending} className="btn-primary w-full disabled:cursor-wait disabled:opacity-60">
            <Icon name="check" className="h-4 w-4" />
            {pending ? 'Menyimpan…' : 'Simpan artikel'}
          </button>
          <p className="mt-2 text-center text-[11px] text-muted">
            {initial.id ? 'Perubahan langsung tersimpan setelah disubmit.' : 'Artikel akan tersimpan sesuai status yang dipilih.'}
          </p>
        </div>
      </aside>
    </form>
  );
}

export function PublishNowForm({ id, title }: { id: number; title: string }) {
  return (
    <form action={publishArticleNowAction} onSubmit={(event) => {
      if (!window.confirm(`Terbitkan “${title}” sekarang?`)) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-grass-800 transition hover:bg-grass-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-600"
      >
        <Icon name="upload" className="h-3.5 w-3.5" />
        Terbitkan
      </button>
    </form>
  );
}

export function ConfirmDeleteArticleForm({ id, title }: { id: number; title: string }) {
  return (
    <form action={deleteArticleAction} onSubmit={(event) => {
      if (!window.confirm(`Hapus artikel “${title}”? Tindakan ini tidak dapat dibatalkan.`)) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        aria-label={`Hapus ${title}`}
      >
        <Icon name="trash" className="h-3.5 w-3.5" />
        Hapus
      </button>
    </form>
  );
}

export function UploadForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(uploadAction, undefined);
  return (
    <form action={action}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <label htmlFor="file" className={label}>Berkas gambar</label>
          <input
            id="file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="mt-1.5 block min-h-11 w-full rounded-xl border border-dashed border-line bg-surface/50 px-3 py-2 text-sm text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-bold file:text-white hover:border-primary/40"
          />
          <p className={hint}>JPEG, PNG, atau WebP · maksimal 5 MB.</p>
        </div>
        <button type="submit" disabled={pending} className="btn-primary shrink-0 disabled:cursor-wait disabled:opacity-60">
          <Icon name="upload" className="h-4 w-4" />
          {pending ? 'Mengunggah…' : 'Unggah'}
        </button>
      </div>
      {state?.error && <div className="mt-4"><Alert>{state.error}</Alert></div>}
      {state?.ok && <div className="mt-4"><Alert kind="success">{state.ok}</Alert></div>}
    </form>
  );
}
