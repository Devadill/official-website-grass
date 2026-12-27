'use client';

import { useState } from 'react';
import { Icon } from '@/components/icons';
import { ModalDialog } from '@/components/modal';
import { DeleteOrgPositionForm, OrgPositionForm } from '../management-forms';
import { Badge, EmptyState, TableShell, Td, Th } from '../ui';

type Media = { filename: string; original_name?: string | null }[];
type Position = { id: number; group_key: string; title: string; name: string; avatar_url: string | null; sort_order: number };

export function StrukturClient({ positions, groups, media }: { positions: Position[]; groups: string[]; media: Media }) {
  const [modal, setModal] = useState<{ mode: 'add' } | { mode: 'edit'; position: Position } | null>(null);
  const groupCount = new Set(positions.map((position) => position.group_key)).size;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="structure-heading" className="font-display text-[15px] font-bold text-ink">Posisi struktur</h2>
          <Badge tone="neutral">{positions.length} posisi</Badge>
          <Badge tone="info">{groupCount} kelompok</Badge>
        </div>
        <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-10 px-4 py-2 text-sm">
          <Icon name="plus" className="h-4 w-4" />
          Tambah struktur
        </button>
      </div>

      {positions.length ? (
        <TableShell label="Struktur organisasi; geser untuk melihat semua kolom" minWidth="min-w-[760px]">
          <caption className="sr-only">Daftar posisi struktur organisasi</caption>
          <thead>
            <tr>
              <Th>Kelompok</Th>
              <Th>Jabatan</Th>
              <Th>Nama</Th>
              <Th className="text-center">Urutan</Th>
              <Th className="text-right">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {positions.map((position, index) => {
              const newGroup = index > 0 && positions[index - 1].group_key !== position.group_key;
              return (
                <tr
                  key={position.id}
                  className={`transition-colors hover:bg-surface/50 ${newGroup ? 'border-t-2 border-primary/15' : ''}`}
                >
                  <Td>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary-soft px-2 py-1 text-[11px] font-bold text-primary-dark">
                      <Icon name="folder" className="h-3 w-3" />
                      {position.group_key}
                    </span>
                  </Td>
                  <Td className="font-semibold text-ink">{position.title}</Td>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      {position.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={position.avatar_url} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-line" />
                      ) : (
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface text-[10px] font-bold text-muted ring-1 ring-line">
                          {position.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="text-muted">{position.name}</span>
                    </div>
                  </Td>
                  <Td className="text-center font-mono text-xs text-muted">{position.sort_order}</Td>
                  <Td>
                    <div className="flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: 'edit', position })}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-primary-dark transition hover:bg-primary-soft"
                      >
                        <Icon name="edit" className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <DeleteOrgPositionForm id={position.id} name={position.title} />
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState
          icon="profile"
          title="Belum ada posisi struktur"
          description="Tambahkan posisi pertama untuk menyusun struktur organisasi PMR Wira."
          action={
            <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-9 px-4 py-2 text-xs">
              <Icon name="plus" className="h-3.5 w-3.5" />
              Tambah posisi
            </button>
          }
        />
      )}

      <ModalDialog
        open={modal !== null}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Edit struktur' : 'Tambah posisi struktur'}
        description={modal?.mode === 'edit' ? 'Perbarui posisi struktur berikut.' : 'Tambahkan posisi baru ke struktur organisasi.'}
        size="lg"
      >
        <OrgPositionForm
          key={modal?.mode === 'edit' ? modal.position.id : 'add'}
          initial={modal?.mode === 'edit' ? modal.position : undefined}
          groups={groups}
          media={media}
          onDone={() => setModal(null)}
        />
      </ModalDialog>
    </>
  );
}
