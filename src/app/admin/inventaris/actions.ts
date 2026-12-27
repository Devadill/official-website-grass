'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/session';
import { clientIp, hashIp } from '@/lib/request';
import { archiveInventoryItem, createInventoryBatch, moveEquipmentStock, moveInventoryStock, saveInventoryItem } from '@/lib/inventory';
import { equipmentMovementSchema, inventoryIdSchema, inventoryBatchSchema, inventoryItemSchema, inventoryMovementSchema } from '@/lib/inventory-validation';
import type { FormState } from '../actions';

function fields(formData: FormData, names: string[]): Record<string, unknown> {
  return Object.fromEntries(names.map((name) => [name, formData.get(name) ?? '']));
}

function revalidateInventory(): void {
  revalidatePath('/admin/inventaris');
  revalidatePath('/admin/inventaris/[id]', 'page');
  revalidatePath('/admin');
}

export async function saveItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (formData.get('kind') === 'equipment') formData.set('min_stock', '0');
  const input = fields(formData, [
    'id', 'code', 'name', 'kind', 'category', 'unit', 'min_stock', 'location', 'description', 'medicine_type', 'usage_notes', 'storage_notes',
  ]);
  if (formData.has('initial_stock')) input.initial_stock = formData.get('initial_stock');
  const parsed = inventoryItemSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input barang tidak valid.' };
  const result = await saveInventoryItem(parsed.data, { userId: user.id, ipHash: hashIp(await clientIp()) });
  if (result.error) return { error: result.error };
  revalidateInventory();
  return { ok: 'Barang disimpan.' };
}

export async function archiveItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = inventoryIdSchema.safeParse(formData.get('id'));
  if (!parsed.success) return { error: 'ID barang tidak valid.' };
  const result = await archiveInventoryItem(parsed.data, { userId: user.id, ipHash: hashIp(await clientIp()) });
  if (result.error) return { error: result.error };
  revalidateInventory();
  return { ok: 'Data diarsipkan. Stok dan riwayat tetap tersimpan.' };
}

export async function moveEquipmentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = equipmentMovementSchema.safeParse(fields(formData, ['item_id', 'direction', 'quantity', 'reason', 'organization']));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input stok tidak valid.' };
  const result = await moveEquipmentStock(parsed.data, { userId: user.id, ipHash: hashIp(await clientIp()) });
  if (result.error) return { error: result.error };
  revalidateInventory();
  return { ok: 'Stok barang berhasil dicatat.' };
}

export async function saveBatchAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = inventoryBatchSchema.safeParse(fields(formData, [
    'item_id', 'batch_number', 'expiry_date', 'received_date', 'supplier', 'initial_quantity', 'condition_notes',
  ]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input batch tidak valid.' };
  const result = await createInventoryBatch(parsed.data, { userId: user.id, ipHash: hashIp(await clientIp()) });
  if (result.error) return { error: result.error };
  revalidateInventory();
  return { ok: 'Batch ditambahkan.' };
}

export async function moveStockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = inventoryMovementSchema.safeParse(fields(formData, ['batch_id', 'direction', 'quantity', 'reason', 'purpose']));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input mutasi tidak valid.' };
  const result = await moveInventoryStock(parsed.data, { userId: user.id, ipHash: hashIp(await clientIp()) });
  if (result.error) return { error: result.error };
  revalidateInventory();
  return { ok: 'Mutasi stok disimpan.' };
}
