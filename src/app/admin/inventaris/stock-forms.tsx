'use client';

import { startTransition, useActionState, useState } from 'react';
import type { InventoryBatch, InventoryItem } from '@/lib/inventory';
import type { FormState } from '../actions';
import { moveStockAction, saveBatchAction } from './actions';
import { Field, FormFeedback, inputClass } from './form-ui';

export function BatchForm({ item }: { item: InventoryItem }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBatchAction, undefined);
  return (
    <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); startTransition(() => action(data)); }} className="space-y-4">
      <input type="hidden" name="item_id" value={item.id} />
      <FormFeedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="batch-number" label="Nomor batch / identitas kelompok barang">
          <input id="batch-number" name="batch_number" required maxLength={100} className={inputClass} />
        </Field>
        <Field id="batch-received" label="Tanggal penerimaan">
          <input id="batch-received" name="received_date" type="date" required className={inputClass} />
        </Field>
        <Field id="batch-expiry" label={item.kind === 'medicine' ? 'Tanggal kedaluwarsa (wajib)' : 'Tanggal kedaluwarsa (opsional)'}>
          <input id="batch-expiry" name="expiry_date" type="date" required={item.kind === 'medicine'} className={inputClass} />
        </Field>
        <Field id="batch-quantity" label={`Stok awal (${item.unit})`}>
          <input id="batch-quantity" name="initial_quantity" type="number" min="0" max="1000000000" step="1" required defaultValue={0} className={inputClass} />
        </Field>
        <Field id="batch-supplier" label="Pemasok / asal barang">
          <input id="batch-supplier" name="supplier" maxLength={150} className={inputClass} />
        </Field>
        <Field id="batch-condition" label="Kondisi / catatan batch">
          <textarea id="batch-condition" name="condition_notes" maxLength={2000} rows={2} className={inputClass} />
        </Field>
      </div>
      <button disabled={pending} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">{pending ? 'Menyimpan...' : 'Tambah batch dan stok awal'}</button>
    </form>
  );
}

export function MovementForm({ item, batches }: { item: InventoryItem; batches: InventoryBatch[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(moveStockAction, undefined);
  const [direction, setDirection] = useState('in');
  if (!batches.length) return <p className="text-sm text-muted">Tambahkan batch terlebih dahulu untuk mencatat stok masuk atau keluar.</p>;
  return (
    <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); startTransition(() => action(data)); }} className="space-y-4">
      <FormFeedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="movement-batch" label="Batch yang dicatat">
          <select id="movement-batch" name="batch_id" required className={inputClass}>
            {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.batch_number} (stok {batch.quantity} {item.unit})</option>)}
          </select>
        </Field>
        <Field id="movement-direction" label="Pergerakan stok">
          <select id="movement-direction" name="direction" value={direction} onChange={(event) => setDirection(event.target.value)} className={inputClass}>
            <option value="in">Stok masuk</option><option value="out">Stok keluar</option>
          </select>
        </Field>
        <Field id="movement-quantity" label={`Jumlah (${item.unit})`}>
          <input id="movement-quantity" name="quantity" type="number" min="1" max="1000000000" step="1" required className={inputClass} />
        </Field>
        {direction === 'out' ? <Field id="movement-purpose" label="Tujuan pengeluaran">
          <select id="movement-purpose" name="purpose" className={inputClass}>
            <option value="use">Pemakaian / penyerahan</option><option value="disposal">Pembuangan / pemusnahan</option>
          </select>
        </Field> : <input type="hidden" name="purpose" value="use" />}
      </div>
      <Field id="movement-reason" label="Alasan / penerima / referensi pencatatan">
        <textarea id="movement-reason" name="reason" required maxLength={1000} rows={2} className={inputClass} />
      </Field>
      <p className="text-sm text-muted">Stok tidak boleh negatif. Obat kedaluwarsa hanya dapat dikeluarkan untuk pembuangan, bukan pemakaian.</p>
      <button disabled={pending} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">{pending ? 'Mencatat...' : 'Catat pergerakan stok'}</button>
    </form>
  );
}
