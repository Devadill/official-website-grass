'use client';

import { useState } from 'react';
import { Icon } from '@/components/icons';
import { ModalDialog } from '@/components/modal';
import { formatDate } from '@/lib/format';
import { DeleteGalleryForm, GalleryForm, ToggleGalleryForm } from './gallery-forms';
import { Badge, EmptyState } from '../ui';

export type GalleryItem = {
  id: number;
  title: string;
  slug: string;
  cover: string | null;
  photos: string[];
  event_date: string | null;
  published: number;
};

type Media = { filename: string; original_name?: string | null }[];

export function GalleryClient({ galleries, media }: { galleries: GalleryItem[]; media: Media }) {
  const [modal, setModal] = useState<{ mode: 'add' } | { mode: 'edit'; gallery: GalleryItem } | null>(null);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="galleries-heading" className="font-display text-[15px] font-bold text-ink">Daftar album</h2>
          <Badge tone="neutral">{galleries.length} album</Badge>
        </div>
        <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-10 px-4 py-2 text-sm">
          <Icon name="plus" className="h-4 w-4" />
          Tambah album
        </button>
      </div>

      {galleries.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {galleries.map((gallery) => (
            <li
              key={gallery.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(38,56,44,0.04),0_12px_32px_-18px_rgba(38,56,44,0.18)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(38,56,44,0.28)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary-soft to-surface">
                {gallery.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={gallery.cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                ) : (
                  <span className="grid h-full place-items-center text-primary/40"><Icon name="image" className="h-8 w-8" /></span>
                )}
                <span className="absolute left-2.5 top-2.5">
                  <Badge tone={gallery.published ? 'success' : 'neutral'} dot>{gallery.published ? 'Terbit' : 'Draf'}</Badge>
                </span>
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-forest-950/70 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                  <Icon name="image" className="h-3 w-3" />
                  {gallery.photos.length}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-4">
                <h3 className="font-display text-[15px] font-bold leading-snug text-ink">{gallery.title}</h3>
                <p className="text-[11px] text-muted">
                  {gallery.event_date ? formatDate(gallery.event_date) : 'Tanpa tanggal'} · {gallery.photos.length} foto
                </p>
                <p className="truncate font-mono text-[10px] text-muted/70">/kegiatan/{gallery.slug}</p>
                <div className="mt-auto flex flex-wrap items-center gap-0.5 border-t border-line/60 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setModal({ mode: 'edit', gallery })}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-primary-dark transition hover:bg-primary-soft"
                  >
                    <Icon name="edit" className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <ToggleGalleryForm id={gallery.id} published={gallery.published} title={gallery.title} />
                  <DeleteGalleryForm id={gallery.id} title={gallery.title} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon="grid"
          title="Belum ada album kegiatan"
          description="Buat album dokumentasi pertama untuk menampilkan foto kegiatan di situs publik."
          action={
            <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-9 px-4 py-2 text-xs">
              <Icon name="plus" className="h-3.5 w-3.5" />
              Tambah album
            </button>
          }
        />
      )}

      <ModalDialog
        open={modal !== null}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Edit album' : 'Tambah album'}
        description={modal?.mode === 'edit' ? 'Perbarui detail album berikut.' : 'Buat album dokumentasi kegiatan baru.'}
        size="lg"
      >
        <GalleryForm
          key={modal?.mode === 'edit' ? modal.gallery.id : 'add'}
          media={media}
          initial={modal?.mode === 'edit' ? {
            id: modal.gallery.id,
            title: modal.gallery.title,
            slug: modal.gallery.slug,
            cover: modal.gallery.cover ?? '',
            photos: modal.gallery.photos.join('\n'),
            event_date: modal.gallery.event_date ? modal.gallery.event_date.slice(0, 10) : '',
            published: modal.gallery.published,
          } : undefined}
          onDone={() => setModal(null)}
        />
      </ModalDialog>
    </>
  );
}
