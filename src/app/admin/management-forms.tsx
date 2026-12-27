'use client';

import { useEffect, useActionState, useState } from 'react';
import type { FormState } from './actions';
import { Alert } from '@/components/alert';
import { Icon } from '@/components/icons';
import { MediaPicker } from './feature-widgets';
import {
  createAdminAccountAction,
  deleteOrgPositionAction,
  resetAdminPasswordAction,
  saveMemberAction,
  saveOrgPositionAction,
  setAdminAccountStatusAction,
  deactivateMemberAction,
} from './management-actions';

const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';
type Media = { filename: string; original_name?: string | null }[];

export function MemberForm({ initial, onDone }: { initial?: { id: number; name: string; class_name: string; position: string; status: string; join_date: string; tenure_start?: string; tenure_end?: string }; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMemberAction, undefined);
  useEffect(() => { if (state?.ok) onDone?.(); }, [state, onDone]);
  return (
    <form action={action} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <div>
        <label className={label} htmlFor="member-name">Nama lengkap</label>
        <input id="member-name" name="name" required maxLength={150} defaultValue={initial?.name} className={input} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="member-class">Kelas</label>
          <input id="member-class" name="class_name" required maxLength={50} defaultValue={initial?.class_name} className={input} />
        </div>
        <div>
          <label className={label} htmlFor="member-position">Jabatan</label>
          <input id="member-position" name="position" required maxLength={100} defaultValue={initial?.position} className={input} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="member-status">Status</label>
          <select id="member-status" name="status" defaultValue={initial?.status ?? 'active'} className={input}>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="member-join-date">Tanggal bergabung</label>
          <input id="member-join-date" name="join_date" type="date" defaultValue={initial?.join_date ?? ''} className={input} />
        </div>
      </div>
      <fieldset className="rounded-xl border border-line bg-surface/40 p-4">
        <legend className="px-1 text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80">Masa kepengurusan</legend>
        <p className="mb-3 text-[11px] leading-5 text-muted">Opsional. Dipakai untuk menandai pengurus yang masa jabatannya sudah berakhir.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="member-tenure-start">Awal jabatan</label>
            <input id="member-tenure-start" name="tenure_start" type="date" defaultValue={initial?.tenure_start ?? ''} className={input} />
          </div>
          <div>
            <label className={label} htmlFor="member-tenure-end">Akhir jabatan</label>
            <input id="member-tenure-end" name="tenure_end" type="date" defaultValue={initial?.tenure_end ?? ''} className={input} />
          </div>
        </div>
      </fieldset>
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        <Icon name="check" className="h-4 w-4" />
        {pending ? 'Menyimpan…' : initial ? 'Simpan perubahan' : 'Tambah anggota'}
      </button>
    </form>
  );
}

export function DeactivateMemberForm({ id, name }: { id: number; name: string }) {
  return (
    <form action={deactivateMemberAction} onSubmit={(event) => { if (!window.confirm(`Nonaktifkan ${name}? Data anggota tetap tersimpan.`)) event.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-amber-800 transition hover:bg-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
      >
        <Icon name="close" className="h-3.5 w-3.5" />
        Nonaktifkan
      </button>
    </form>
  );
}

export function OrgPositionForm({ initial, groups, media, onDone }: { initial?: { id: number; group_key: string; title: string; name: string; avatar_url: string | null; sort_order: number }; groups: string[]; media: Media; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOrgPositionAction, undefined);
  useEffect(() => { if (state?.ok) onDone?.(); }, [state, onDone]);
  const [avatar, setAvatar] = useState(initial?.avatar_url ?? '');
  const groupOptions = [...new Set([...(groups ?? []), ...(initial?.group_key ? [initial.group_key] : [])])];
  const [groupKey, setGroupKey] = useState(initial?.group_key ?? groupOptions[0] ?? '');
  return (
    <form action={action} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <div>
        <label className={label} htmlFor="org-group">Kelompok</label>
        <select
          id="org-group"
          value={groupOptions.includes(groupKey) ? groupKey : '__new'}
          onChange={(event) => setGroupKey(event.target.value === '__new' ? '' : event.target.value)}
          className={input}
        >
          {groupOptions.map((group) => <option value={group} key={group}>{group}</option>)}
          <option value="__new">Kelompok baru…</option>
        </select>
        {(!groupOptions.length || !groupOptions.includes(groupKey)) && (
          <input aria-label="Nama kelompok baru" value={groupKey} onChange={(event) => setGroupKey(event.target.value)} maxLength={30} placeholder="Contoh: bidang" className={input} />
        )}
        <input type="hidden" name="group_key" value={groupKey} />
      </div>
      <div>
        <label className={label} htmlFor="org-title">Jabatan</label>
        <input id="org-title" name="title" required maxLength={100} defaultValue={initial?.title} className={input} />
      </div>
      <div>
        <label className={label} htmlFor="org-name">Nama</label>
        <input id="org-name" name="name" required maxLength={150} defaultValue={initial?.name} className={input} />
      </div>
      <MediaPicker id="avatar_url" label="Avatar (opsional)" value={avatar} media={media} onChange={setAvatar} />
      <div>
        <label className={label} htmlFor="org-sort">Urutan tampil</label>
        <input id="org-sort" name="sort_order" type="number" min="0" max="9999" defaultValue={initial?.sort_order ?? 0} className={input} />
      </div>
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        <Icon name="check" className="h-4 w-4" />
        {pending ? 'Menyimpan…' : initial ? 'Simpan perubahan' : 'Tambah posisi'}
      </button>
    </form>
  );
}

export function DeleteOrgPositionForm({ id, name }: { id: number; name: string }) {
  return (
    <form action={deleteOrgPositionAction} onSubmit={(event) => { if (!window.confirm(`Hapus posisi ${name}?`)) event.preventDefault(); }}>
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

function TemporaryPassword({ value }: { value?: string }) {
  return value ? (
    <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
      <p className="flex items-center gap-1.5 font-bold">
        <Icon name="key" className="h-4 w-4" />
        Password sementara — tampilkan/simpan sekarang
      </p>
      <p className="mt-1 text-[11px] leading-5">Password ini hanya ditampilkan setelah operasi ini. Pengguna wajib menggantinya saat masuk.</p>
      <code className="mt-2 block select-all break-all rounded-lg bg-white p-2 font-mono text-xs">{value}</code>
    </div>
  ) : null;
}

export function CreateAdminAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createAdminAccountAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <TemporaryPassword value={state?.temporaryPassword} />
      <div>
        <label className={label} htmlFor="new-admin-username">Username</label>
        <input id="new-admin-username" name="username" required minLength={3} maxLength={100} autoComplete="off" className={input} />
      </div>
      <p className="text-[11px] leading-5 text-muted">Akun baru mendapat peran admin dan password sementara. Peran akun tidak dapat diubah dari halaman ini.</p>
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        <Icon name="plus" className="h-4 w-4" />
        {pending ? 'Membuat…' : 'Buat akun'}
      </button>
    </form>
  );
}

export function ResetAdminPasswordForm({ id, username }: { id: number; username: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetAdminPasswordAction, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      {state?.error && <p role="alert" className="text-[11px] text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" aria-live="polite" aria-atomic="true" className="text-[11px] text-green-700">{state.ok}</p>}
      <TemporaryPassword value={state?.temporaryPassword} />
      <button
        type="submit"
        disabled={pending}
        onClick={(event) => { if (!window.confirm(`Reset password untuk ${username}?`)) event.preventDefault(); }}
        className="min-h-8 rounded-lg border border-line bg-white px-3 text-[11px] font-bold text-primary-dark transition hover:bg-primary-soft disabled:opacity-60"
      >
        {pending ? 'Memproses…' : 'Reset password'}
      </button>
    </form>
  );
}

export function AdminAccountStatusForm({ id, status, username, isSelf }: { id: number; status: string; username: string; isSelf: boolean }) {
  const nextStatus = status === 'active' ? 'inactive' : 'active';
  return (
    <form action={setAdminAccountStatusAction} onSubmit={(event) => { if (!window.confirm(`${nextStatus === 'inactive' ? 'Nonaktifkan' : 'Aktifkan'} akun ${username}?`)) event.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={nextStatus} />
      <button
        type="submit"
        disabled={isSelf}
        title={isSelf ? 'Akun yang sedang digunakan tidak dapat dinonaktifkan' : undefined}
        className="min-h-8 rounded-lg border border-line bg-white px-3 text-[11px] font-bold text-slate-700 transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
      </button>
    </form>
  );
}
