import { describe, expect, it, vi } from 'vitest';
import { expiryStatus, inventoryBatchSchema, inventoryIdSchema, inventoryItemSchema, inventoryMovementSchema, jakartaDateTime } from '@/lib/inventory-validation';

const item = { id: '', code: 'MED-1', name: 'Obat', kind: 'medicine', category: 'P3K', unit: 'tablet', min_stock: '0', location: '', description: '', medicine_type: 'Tablet', usage_notes: 'Sesuai label kemasan', storage_notes: '' };
const batch = { item_id: '1', batch_number: 'B-1', expiry_date: '', received_date: '2026-12-18', supplier: '', initial_quantity: '0', condition_notes: '' };
const movement = { batch_id: '1', direction: 'out', quantity: '1', reason: 'Pemakaian', purpose: 'use' };

describe('inventory validation', () => {
  it('requires medicine type and usage on the server but permits equipment without them', () => {
    expect(inventoryItemSchema.safeParse({ ...item, medicine_type: ' ' }).success).toBe(false);
    expect(inventoryItemSchema.safeParse({ ...item, usage_notes: '' }).success).toBe(false);
    expect(inventoryItemSchema.safeParse({ ...item, kind: 'equipment', medicine_type: '', usage_notes: '' }).success).toBe(true);
  });
  it.each(['', '0', '-1', '1.5', '1e2', ' 1', '+1', '1abc', '1000000001'])('rejects invalid IDs %s', (id) => {
    expect(inventoryIdSchema.safeParse(id).success).toBe(false);
  });
  it('accepts positive integer IDs up to the cap', () => {
    expect(inventoryIdSchema.parse('1000000000')).toBe(1_000_000_000);
  });
  it('parses optional edit IDs and nonnegative counts', () => {
    expect(inventoryItemSchema.parse(item)).toMatchObject({ id: undefined, min_stock: 0 });
    expect(inventoryItemSchema.parse({ ...item, id: '1' }).id).toBe(1);
    expect(inventoryBatchSchema.parse(batch)).toMatchObject({ initial_quantity: 0, expiry_date: null });
  });
  it.each(['-1', '1.2', '', '1000000001'])('rejects invalid initial counts %s', (initial_quantity) => {
    expect(inventoryBatchSchema.safeParse({ ...batch, initial_quantity }).success).toBe(false);
  });
  it('rejects invalid enums and zero movement quantity', () => {
    expect(inventoryItemSchema.safeParse({ ...item, kind: 'other' }).success).toBe(false);
    for (const changed of [{ direction: 'other' }, { purpose: 'other' }, { purpose: '' }, { quantity: '0' }, { direction: 'in', purpose: 'disposal' }]) {
      expect(inventoryMovementSchema.safeParse({ ...movement, ...changed }).success).toBe(false);
    }
  });
  it.each(['2026-02-29', '2026-13-01', '', '2026-2-01', '0000-01-01'])('rejects invalid required dates %s', (received_date) => {
    expect(inventoryBatchSchema.safeParse({ ...batch, received_date }).success).toBe(false);
  });
  it('accepts leap days and trims text without accepting files', () => {
    expect(inventoryBatchSchema.parse({ ...batch, received_date: '2028-02-29' }).received_date).toBe('2028-02-29');
    expect(inventoryItemSchema.parse({ ...item, code: ' MED-1 ' }).code).toBe('MED-1');
    expect(inventoryItemSchema.safeParse({ ...item, name: new Blob(['bad']) }).success).toBe(false);
  });
});

describe('expiry status in WIB', () => {
  it.each([
    [null, 'none'], ['2026-12-17', 'expired'], ['2026-12-18', 'expired'],
    ['2026-12-19', 'soon'], ['2027-01-17', 'soon'], ['2027-01-18', 'valid'],
  ] as const)('classifies %s as %s', (expiry, expected) => {
    expect(expiryStatus(expiry, '2026-12-18')).toBe(expected);
  });
  it('formats Jakarta time across UTC midnight', () => {
    expect(jakartaDateTime(new Date('2026-12-17T18:30:00Z'))).toBe('2026-12-18 01:30:00');
  });
  it('defaults to the Jakarta day rather than the UTC day', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-17T18:30:00Z'));
      expect(expiryStatus('2026-12-18')).toBe('expired');
      expect(expiryStatus('2026-12-19')).toBe('soon');
    } finally {
      vi.useRealTimers();
    }
  });
  it('rejects malformed dates instead of pretending they are valid', () => {
    expect(() => expiryStatus('2026-02-30', '2026-12-18')).toThrow();
    expect(() => expiryStatus(null, 'bad')).toThrow();
  });
});
