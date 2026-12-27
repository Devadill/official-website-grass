'use client';

import { useState } from 'react';
import type { FormState } from '../actions';
import { archiveItemAction } from './actions';
import { FormFeedback } from './form-ui';

export function ArchiveForm({ id, name }: { id: number; name: string }) {
  const [state, setState] = useState<FormState>();
  const [pending, setPending] = useState(false);
  return <form className="mt-2" onSubmit={async (event) => {
    event.preventDefault();
    if (!window.confirm(`Hapus ${name} dari daftar? Data akan diarsipkan; stok dan riwayat tetap tersimpan.`)) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    try {
      const result = await archiveItemAction(state, data);
      setState(result);
      if (result?.ok) window.location.reload();
    } catch (error) {
      console.error('Gagal mengarsipkan inventaris:', error);
      setState({ error: 'Pengarsipan belum dapat dikonfirmasi. Muat ulang daftar sebelum mencoba lagi.' });
    } finally { setPending(false); }
  }}>
    <input type="hidden" name="id" value={id} />
    <FormFeedback state={state} />
    <button type="submit" disabled={pending} aria-label={`Hapus ${name}`} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-60">{pending ? 'Mengarsipkan...' : 'Hapus'}</button>
  </form>;
}
