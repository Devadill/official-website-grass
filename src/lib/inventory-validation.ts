import { z } from 'zod';

export const MAX_INVENTORY_QUANTITY = 1_000_000_000;

export function jakartaDateTime(now = new Date()): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

export function jakartaToday(): string {
  return jakartaDateTime().slice(0, 10);
}

export function isInventoryDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01') return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function expiryStatus(expiry: string | null, today = jakartaToday()): 'none' | 'expired' | 'soon' | 'valid' {
  if (!isInventoryDate(today)) throw new Error('Tanggal acuan tidak valid.');
  if (expiry === null) return 'none';
  if (!isInventoryDate(expiry)) throw new Error('Tanggal kedaluwarsa tidak valid.');
  if (expiry <= today) return 'expired';
  const days = (Date.parse(`${expiry}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;
  return days <= 30 ? 'soon' : 'valid';
}

const integer = z.string().regex(/^\d+$/, 'Gunakan bilangan bulat tanpa tanda atau pecahan.')
  .transform(Number).refine((value) => Number.isSafeInteger(value) && value <= MAX_INVENTORY_QUANTITY, 'Nilai maksimal 1.000.000.000.');
export const inventoryIdSchema = integer.refine((value) => value > 0, 'ID harus lebih dari nol.');
const date = z.string().refine(isInventoryDate, 'Tanggal harus valid dengan format YYYY-MM-DD.');
const text = (max: number) => z.string().trim().max(max, `Teks maksimal ${max} karakter.`);

export const inventoryItemSchema = z.object({
  id: z.union([z.literal('').transform(() => undefined), inventoryIdSchema]),
  code: text(100).min(1, 'Kode barang wajib diisi.'),
  name: text(150).min(1, 'Nama barang wajib diisi.'),
  kind: z.enum(['equipment', 'medicine']),
  category: text(100).min(1, 'Kategori wajib diisi.'),
  unit: text(30).min(1, 'Satuan wajib diisi.'),
  min_stock: integer,
  initial_stock: integer.optional(),
  location: text(150),
  description: text(2000),
  medicine_type: text(100),
  usage_notes: text(2000),
  storage_notes: text(2000),
}).superRefine((value, context) => {
  if (value.kind === 'medicine' && !value.medicine_type) context.addIssue({ code: 'custom', path: ['medicine_type'], message: 'Jenis obat wajib diisi.' });
  if (value.kind === 'medicine' && !value.usage_notes) context.addIssue({ code: 'custom', path: ['usage_notes'], message: 'Kegunaan obat wajib diisi.' });
  if (value.initial_stock !== undefined && (value.id !== undefined || value.kind !== 'equipment')) context.addIssue({ code: 'custom', path: ['initial_stock'], message: 'Stok awal hanya untuk barang inventaris baru.' });
});

export const inventoryBatchSchema = z.object({
  item_id: inventoryIdSchema,
  batch_number: text(100).min(1, 'Nomor batch wajib diisi.'),
  expiry_date: z.union([z.literal('').transform(() => null), date]),
  received_date: date,
  supplier: text(150),
  initial_quantity: integer,
  condition_notes: text(2000),
});

export const inventoryMovementSchema = z.object({
  batch_id: inventoryIdSchema,
  direction: z.enum(['in', 'out']),
  quantity: integer.refine((value) => value > 0, 'Jumlah mutasi harus lebih dari nol.'),
  reason: text(1000).min(1, 'Alasan mutasi wajib diisi.'),
  purpose: z.enum(['use', 'disposal']),
}).refine((value) => value.purpose !== 'disposal' || value.direction === 'out', {
  message: 'Pembuangan hanya berlaku untuk stok keluar.', path: ['purpose'],
});

export type InventoryItemInput = z.infer<typeof inventoryItemSchema>;
export type InventoryBatchInput = z.infer<typeof inventoryBatchSchema>;
export type InventoryMovementInput = z.infer<typeof inventoryMovementSchema>;

export const equipmentMovementSchema = z.object({
  item_id: inventoryIdSchema,
  direction: z.enum(['in', 'out']),
  quantity: integer.refine((value) => value > 0, 'Jumlah harus lebih dari nol.'),
  reason: text(700).min(1, 'Alasan wajib diisi.'),
  organization: text(150),
});
export type EquipmentMovementInput = z.infer<typeof equipmentMovementSchema>;
