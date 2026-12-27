'use client';

import { useState } from 'react';
import { Icon } from '@/components/icons';
import { ModalDialog } from '@/components/modal';
import { formatDateTimeRange, toJakartaInput } from '@/lib/format';
import Link from 'next/link';
import { ActivityForm, DeleteActivityForm, ToggleActivityForm } from '../agenda-forms';
import { Badge, EmptyState, TableShell, Td, Th } from '../ui';

export type AgendaItem = {
  id: number;
  title: string;
  summary: string;
  location: string;
  starts_at: string;
  ends_at: string | null;
  published: number;
  gallery_id: number | null;
};

export function AgendaClient({ activities, galleries }: { activities: AgendaItem[]; galleries: { id: number; title: string }[] }) {
  const [modal, setModal] = useState<{ mode: 'add' } | { mode: 'edit'; activity: AgendaItem } | null>(null);
  const now = Date.now();
  const upcoming = activities.filter((activity) => {
    const end = activity.ends_at ? new Date(activity.ends_at).getTime() : new Date(activity.starts_at).getTime();
    return end >= now;
  }).length;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="agenda-heading" className="font-display text-[15px] font-bold text-ink">Daftar agenda</h2>
          <Badge tone="neutral">{activities.length} agenda</Badge>
          <Badge tone="success" dot>{upcoming} mendatang</Badge>
        </div>
        <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-10 px-4 py-2 text-sm">
          <Icon name="plus" className="h-4 w-4" />
          Tambah agenda
        </button>
      </div>

      {activities.length ? (
        <TableShell label="Daftar agenda; geser untuk melihat semua kolom" minWidth="min-w-[860px]">
          <caption className="sr-only">Daftar agenda kegiatan</caption>
          <thead>
            <tr>
              <Th>Kegiatan</Th>
              <Th>Waktu</Th>
              <Th>Lokasi</Th>
              <Th>Status</Th>
              <Th className="text-right">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => {
              const end = activity.ends_at ? new Date(activity.ends_at).getTime() : new Date(activity.starts_at).getTime();
              const past = end < now;
              return (
                <tr key={activity.id} className="transition-colors hover:bg-surface/50">
                  <Td className="max-w-[320px]">
                    <p className="font-semibold leading-5 text-ink">{activity.title}</p>
                    {activity.summary && <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted">{activity.summary}</p>}
                    {activity.gallery_id && <p className="mt-1 text-[11px] text-primary">Terhubung dengan album {galleries.find((gallery) => gallery.id === activity.gallery_id)?.title ?? `#${activity.gallery_id}`}</p>}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{formatDateTimeRange(activity.starts_at, activity.ends_at)}</Td>
                  <Td className="text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="pin" className="h-3.5 w-3.5 shrink-0 text-primary/50" />
                      {activity.location || '—'}
                    </span>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={activity.published ? 'success' : 'neutral'} dot>{activity.published ? 'Terbit' : 'Draf'}</Badge>
                      {past && <Badge tone="warning">Selesai</Badge>}
                    </div>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: 'edit', activity })}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-primary-dark transition hover:bg-primary-soft"
                      >
                        <Icon name="edit" className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <ToggleActivityForm id={activity.id} published={activity.published} title={activity.title} />
                      <DeleteActivityForm id={activity.id} title={activity.title} />
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState
          icon="calendar"
          title="Belum ada agenda kegiatan"
          description="Tambahkan kegiatan pertama agar tampil di halaman Kegiatan publik."
          action={
            <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-9 px-4 py-2 text-xs">
              <Icon name="plus" className="h-3.5 w-3.5" />
              Tambah agenda
            </button>
          }
        />
      )}

      <ModalDialog
        open={modal !== null}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Edit agenda' : 'Tambah agenda'}
        description={modal?.mode === 'edit' ? 'Perbarui detail kegiatan berikut.' : 'Jadwalkan kegiatan baru untuk ditampilkan di halaman Kegiatan.'}
        size="lg"
      >
        <ActivityForm
          galleries={galleries}
          key={modal?.mode === 'edit' ? modal.activity.id : 'add'}
          initial={modal?.mode === 'edit' ? {
            id: modal.activity.id,
            title: modal.activity.title,
            summary: modal.activity.summary,
            location: modal.activity.location,
            starts_at: toJakartaInput(modal.activity.starts_at),
            ends_at: toJakartaInput(modal.activity.ends_at),
            published: modal.activity.published,
            gallery_id: modal.activity.gallery_id,
          } : undefined}
          onDone={() => setModal(null)}
        />
      </ModalDialog>
    </>
  );
}
