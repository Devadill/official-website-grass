'use client';

import { startTransition, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { InventoryItem } from '@/lib/inventory';
import type { FormState } from '../actions';
import { saveItemAction } from './actions';
import { Field, FormFeedback, inputClass } from './form-ui';

export function ItemForm({ item, defaultKind = 'equipment' }: { item?: InventoryItem; defaultKind?: 'equipment' | 'medicine' }) {
  const router = useRouter();
  const [state, setState] = useState<FormState>(undefined);
  const [pending, startTransition] = useTransition();
  const kind = item?.kind ?? defaultKind;
  const prefix = item ? `item-${item.id}` : 'new-item';
  const fields = [
    { name: 'code', label: 'Kode barang', max: 100, required: true },
    { name: 'name', label: 'Nama barang / obat', max: 150, required: true },
    { name: 'category', label: 'Kategori', max: 100, required: true },
    { name: 'unit', label: 'Satuan (misalnya tablet, botol, unit)', max: 30, required: true },
    { name: 'location', label: 'Lokasi penyimpanan', max: 150, required: false },
  ] as const;
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      startTransition(async () => {
        const result = await saveItemAction(state, data);
        setState(result);
        if (result?.ok) {
          if (!item) {
            form.reset();
          }
          router.refresh();
        }
      });
    }} className="space-y-4">
      <FormFeedback state={state} />
      {item && <input type="hidden" name="id" value={item.id} />}
      <Field id={`${prefix}-kind`} label="Jenis pencatatan">
        {item ? <><input type="hidden" name="kind" value={item.kind} /><p className="mt-2 text-sm text-ink">{item.kind === 'medicine' ? 'Obat' : 'Barang inventaris'} (tidak dapat diubah)</p></> :
          <><input type="hidden" name="kind" value={kind} /><p className="mt-2 text-sm text-ink">{kind === 'medicine' ? 'Obat' : 'Barang inventaris'}</p></>}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => <Field key={field.name} id={`${prefix}-${field.name}`} label={field.label}>
          <input id={`${prefix}-${field.name}`} name={field.name} required={field.required} maxLength={field.max} defaultValue={item?.[field.name] ?? ''} className={inputClass} />
        </Field>)}
        {kind === 'medicine' && <Field id={`${prefix}-min_stock`} label="Batas stok minimum">
          <input id={`${prefix}-min_stock`} type="number" name="min_stock" min="0" max="1000000000" step="1" required defaultValue={item?.min_stock ?? 0} className={inputClass} />
        </Field>}
        {kind === 'equipment' && !item && <Field id={`${prefix}-initial-stock`} label="Total stok awal">
          <input id={`${prefix}-initial-stock`} type="number" name="initial_stock" min="0" max="1000000000" step="1" required defaultValue={0} className={inputClass} />
        </Field>}
      </div>
      {kind === 'medicine' && <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${prefix}-medicine_type`} label="Jenis / bentuk obat">
          <input id={`${prefix}-medicine_type`} name="medicine_type" required maxLength={100} defaultValue={item?.medicine_type ?? ''} className={inputClass} />
        </Field>
        <Field id={`${prefix}-usage_notes`} label="Kegunaan obat (sesuai label / petugas kesehatan)">
          <textarea id={`${prefix}-usage_notes`} name="usage_notes" required maxLength={2000} rows={3} defaultValue={item?.usage_notes ?? ''} className={inputClass} />
        </Field>
      </div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${prefix}-description`} label="Detail tambahan (spesifikasi, merek, kekuatan obat)">
          <textarea id={`${prefix}-description`} name="description" maxLength={2000} rows={3} defaultValue={item?.description ?? ''} className={inputClass} />
        </Field>
        <Field id={`${prefix}-storage_notes`} label="Petunjuk penyimpanan">
          <textarea id={`${prefix}-storage_notes`} name="storage_notes" maxLength={2000} rows={3} defaultValue={item?.storage_notes ?? ''} className={inputClass} />
        </Field>
      </div>
      {kind === 'medicine' && <p className="text-sm text-muted">Pencatatan ini bukan rekomendasi medis. Isi kegunaan dan detail obat dari kemasan atau petugas kesehatan.</p>}
      <button type="submit" disabled={pending} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">{pending ? 'Menyimpan...' : item ? 'Simpan detail barang' : 'Simpan barang baru'}</button>
    </form>
  );
}
