'use client';

import { useActionState, useState } from 'react';
import { saveSettingsAction } from '../content-actions';
import type { FormState } from '../actions';
import { Alert } from '@/components/alert';
import { Icon, type IconName } from '@/components/icons';
import { MediaPathAppender } from '../feature-widgets';

type Raw = Record<string, string | null | undefined>;

const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';

function Fieldset({
  title,
  description,
  icon,
  children,
  wide = false,
}: {
  title: string;
  description?: string;
  icon: IconName;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <fieldset
      className={`min-w-0 overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-18px_rgba(38,56,44,0.18)] ${
        wide ? 'xl:col-span-2' : ''
      }`}
    >
      <legend className="sr-only">{title}</legend>
      <div className="flex items-start gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-dark">
          <Icon name={icon} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold tracking-tight text-ink">{title}</p>
          {description && <p className="mt-0.5 text-[11px] leading-5 text-muted">{description}</p>}
        </div>
      </div>
      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">{children}</div>
    </fieldset>
  );
}

export function SettingsForm({ values, media }: { values: Raw; media: { filename: string; original_name?: string | null }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettingsAction, undefined);
  const [slideshow, setSlideshow] = useState(values.home_slideshow ?? '');
  const [gallery, setGallery] = useState(values.home_gallery ?? '');
  const v = (k: string) => values[k] ?? '';
  const field = (name: string, text: string, multiline = false, rows = 3) => (
    <div>
      <label htmlFor={name} className={label}>{text}</label>
      {multiline ? (
        <textarea id={name} name={name} rows={rows} defaultValue={v(name)} className={input} />
      ) : (
        <input id={name} name={name} defaultValue={v(name)} className={input} />
      )}
    </div>
  );

  return (
    <form action={action} className="mt-5 grid items-start gap-4 xl:grid-cols-2">
      {state?.error && <div className="xl:col-span-2"><Alert>{state.error}</Alert></div>}
      {state?.ok && <div className="xl:col-span-2"><Alert kind="success">{state.ok}</Alert></div>}

      <Fieldset title="Identitas" description="Informasi yang memperkenalkan organisasi di situs." icon="spark" wide>
        <div className="grid gap-4 md:grid-cols-2">
          {field('site_title', 'Judul situs')}
          {field('site_description', 'Deskripsi singkat', true, 2)}
        </div>
      </Fieldset>

      <Fieldset title="Visi & Misi" description="Arah dan tujuan organisasi." icon="heart">
        {field('vision', 'Visi', true, 4)}
        {field('mission', 'Misi (satu poin per baris)', true, 6)}
      </Fieldset>

      <Fieldset title="Kontak & Sosial" description="Kanal yang dapat digunakan pengunjung untuk menghubungi PMR Wira." icon="contact">
        {field('contact_address', 'Alamat', true, 2)}
        <div className="grid gap-4 sm:grid-cols-2">
          {field('contact_phone', 'Telepon')}
          {field('contact_email', 'Email')}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {field('social_instagram', 'Instagram (URL)')}
          {field('social_facebook', 'Facebook (URL)')}
          {field('social_youtube', 'YouTube (URL)')}
        </div>
      </Fieldset>

      <Fieldset title="Beranda" description="Atur gambar yang ditampilkan pada slideshow dan galeri halaman utama." icon="image" wide>
        <div className="grid gap-4 md:grid-cols-2">
          <MediaPathAppender id="home_slideshow" label="Slideshow (satu path per baris)" value={slideshow} media={media} onChange={setSlideshow} />
          <MediaPathAppender id="home_gallery" label="Galeri (satu path per baris)" value={gallery} media={media} onChange={setGallery} />
        </div>
      </Fieldset>

      <div className="xl:col-span-2">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line/80 bg-white p-3 shadow-[0_1px_2px_rgba(38,56,44,0.04)]">
          <button type="submit" disabled={pending} className="btn-primary disabled:cursor-wait disabled:opacity-60">
            <Icon name="check" className="h-4 w-4" />
            {pending ? 'Menyimpan…' : 'Simpan pengaturan'}
          </button>
          <p className="text-[11px] text-muted">Perubahan berlaku untuk seluruh halaman publik.</p>
        </div>
      </div>
    </form>
  );
}
