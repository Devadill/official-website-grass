'use client';

import { useState } from 'react';
import { Icon } from '@/components/icons';
import { formatDate } from '@/lib/format';
import { ModalDialog } from '@/components/modal';
import { DeactivateMemberForm, MemberForm } from '../management-forms';
import { Badge, EmptyState, TableShell, Td, Th } from '../ui';

type Member = { id: number; name: string; class_name: string; position: string; status: string; join_date: string | null; tenure_start: string | null; tenure_end: string | null };

const dateInput = (value: string | null | undefined) => (value ? value.slice(0, 10) : '');

function tenureLabel(member: Member): string {
  const start = member.tenure_start ? formatDate(member.tenure_start) : '';
  const end = member.tenure_end ? formatDate(member.tenure_end) : '';
  if (!start && !end) return '—';
  if (start && end) return `${start} – ${end}`;
  return start ? `Sejak ${start}` : `Sampai ${end}`;
}

function tenureEnded(member: Member): boolean {
  if (!member.tenure_end) return false;
  const end = new Date(`${member.tenure_end.slice(0, 10)}T23:59:59+07:00`);
  return end.getTime() < Date.now();
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export function MembersClient({ members }: { members: Member[] }) {
  const [modal, setModal] = useState<{ mode: 'add' } | { mode: 'edit'; member: Member } | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'ended'>('all');
  const visible = members.filter((member) => {
    if (filter === 'active') return !tenureEnded(member);
    if (filter === 'ended') return tenureEnded(member);
    return true;
  });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="members-heading" className="font-display text-[15px] font-bold text-ink">Daftar anggota</h2>
          <Badge tone="neutral">{visible.length} anggota</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-xl border border-line bg-white p-1 shadow-sm" role="group" aria-label="Filter masa kepengurusan">
            {([['all', 'Semua'], ['active', 'Aktif'], ['ended', 'Jabatan habis']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`min-h-8 rounded-lg px-3 text-xs font-bold transition ${
                  filter === value ? 'bg-primary text-white shadow-sm' : 'text-muted hover:bg-surface hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-10 px-4 py-2 text-sm">
            <Icon name="plus" className="h-4 w-4" />
            Tambah anggota
          </button>
        </div>
      </div>

      {visible.length ? (
        <TableShell label="Daftar anggota; geser untuk melihat semua kolom" minWidth="min-w-[880px]">
          <caption className="sr-only">Daftar anggota PMR</caption>
          <thead>
            <tr>
              <Th>Nama</Th>
              <Th>Kelas</Th>
              <Th>Jabatan</Th>
              <Th>Masa jabatan</Th>
              <Th>Status</Th>
              <Th className="text-right">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((member) => (
              <tr key={member.id} className="transition-colors hover:bg-surface/50">
                <Td>
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-soft text-[11px] font-extrabold text-primary-dark ring-1 ring-primary/10">
                      {initials(member.name)}
                    </span>
                    <span className="font-semibold text-ink">{member.name}</span>
                  </div>
                </Td>
                <Td className="text-muted">{member.class_name}</Td>
                <Td className="text-muted">{member.position}</Td>
                <Td className="text-xs text-muted">
                  <span className="block">{tenureLabel(member)}</span>
                  {tenureEnded(member) && <span className="mt-1 inline-block"><Badge tone="warning">Jabatan habis</Badge></span>}
                </Td>
                <Td>
                  <Badge tone={member.status === 'active' ? 'success' : 'neutral'} dot>
                    {member.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-0.5">
                    <button
                      type="button"
                      onClick={() => setModal({ mode: 'edit', member })}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-primary-dark transition hover:bg-primary-soft"
                    >
                      <Icon name="edit" className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    {member.status === 'active' && <DeactivateMemberForm id={member.id} name={member.name} />}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState
          icon="people"
          title={filter === 'all' ? 'Belum ada data anggota' : 'Tidak ada anggota pada filter ini'}
          description={filter === 'all' ? 'Tambahkan anggota pertama untuk mulai mengelola keanggotaan PMR.' : 'Coba pilih filter lain untuk melihat anggota.'}
          action={
            filter === 'all' ? (
              <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary min-h-9 px-4 py-2 text-xs">
                <Icon name="plus" className="h-3.5 w-3.5" />
                Tambah anggota
              </button>
            ) : undefined
          }
        />
      )}

      <ModalDialog
        open={modal !== null}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Edit anggota' : 'Tambah anggota'}
        description={modal?.mode === 'edit' ? 'Perbarui data anggota berikut.' : 'Tambahkan anggota baru ke daftar PMR.'}
        size="lg"
      >
        <MemberForm
          key={modal?.mode === 'edit' ? modal.member.id : 'add'}
          initial={modal?.mode === 'edit' ? {
            ...modal.member,
            join_date: dateInput(modal.member.join_date),
            tenure_start: dateInput(modal.member.tenure_start),
            tenure_end: dateInput(modal.member.tenure_end),
          } : undefined}
          onDone={() => setModal(null)}
        />
      </ModalDialog>
    </>
  );
}
