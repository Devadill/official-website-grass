'use client';

import { useState } from 'react';
import type { FormState } from '../actions';
import { moveEquipmentAction } from './actions';
import { Field, FormFeedback, inputClass } from './form-ui';

export function EquipmentForm({ id, unit }: { id: number; unit: string }) {
  const [state, setState] = useState<FormState>();
  const [pending, setPending] = useState(false);
  return <form className="space-y-4" onSubmit={async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    try {
      const result = await moveEquipmentAction(state, data);
      setState(result);
      if (result?.ok) { form.reset(); window.location.reload(); }
    } catch (error) {
      console.error('Gagal mencatat stok barang:', error);
      setState({ error: 'Pencatatan belum dapat dikonfirmasi. Muat ulang dan periksa riwayat sebelum mencoba lagi.' });
    } finally { setPending(false); }
  }}>
    <input type="hidden" name="item_id" value={id} />
    <FormFeedback state={state} />
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id="equipment-direction" label="Pencatatan stok">
        <select id="equipment-direction" name="direction" className={inputClass}><option value="in">Masuk / pengembalian</option><option value="out">Keluar / dipinjamkan</option></select>
      </Field>
      <Field id="equipment-quantity" label={`Jumlah (${unit})`}>
        <input id="equipment-quantity" name="quantity" type="number" required min="1" max="1000000000" step="1" className={inputClass} />
      </Field>
    </div>
    <Field id="equipment-organization" label="Organisasi peminjam / pengembali (opsional)">
      <input id="equipment-organization" name="organization" maxLength={150} className={inputClass} />
    </Field>
    <Field id="equipment-reason" label="Alasan / catatan">
      <textarea id="equipment-reason" name="reason" required maxLength={700} rows={2} className={inputClass} />
    </Field>
    <p className="text-sm text-muted">Total stok menunjukkan barang yang tersedia. Peminjaman mengurangi stok; pengembalian menambah stok. Nama organisasi disimpan dalam riwayat.</p>
    <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">{pending ? 'Mencatat...' : 'Catat stok barang'}</button>
  </form>;
}
