import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  execute: vi.fn(), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn(),
  getConnection: vi.fn(), query: vi.fn(), one: vi.fn(),
}));
vi.mock('@/lib/db', () => ({ pool: { getConnection: mocks.getConnection }, query: mocks.query, one: mocks.one }));
import { archiveInventoryItem, createInventoryBatch, getInventoryDetails, listInventoryItems, moveEquipmentStock, moveInventoryStock, saveInventoryItem } from '@/lib/inventory';
import { inventoryBatchSchema, inventoryItemSchema, inventoryMovementSchema } from '@/lib/inventory-validation';

const actor = { userId: 2, ipHash: 'hash' };
const item = inventoryItemSchema.parse({ id: '1', code: 'M-1', name: 'Obat', kind: 'medicine', category: 'P3K', unit: 'tablet', min_stock: '0', location: '', description: '', medicine_type: 'Tablet', usage_notes: 'Sesuai label', storage_notes: '' });
const batch = inventoryBatchSchema.parse({ item_id: '1', batch_number: 'B-1', expiry_date: '2099-01-01', received_date: '2026-12-18', supplier: '', initial_quantity: '5', condition_notes: '' });
const move = inventoryMovementSchema.parse({ batch_id: '1', direction: 'out', quantity: '3', reason: 'Pemakaian', purpose: 'use' });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getConnection.mockResolvedValue(mocks);
  mocks.execute.mockResolvedValue([{ insertId: 9, affectedRows: 1 }]);
});

describe('inventory transactional writes', () => {
  it('archives without deleting stock or history and commits audit atomically', async () => {
    mocks.execute.mockResolvedValueOnce([[{ id: 1 }]]);
    expect(await archiveInventoryItem(1, actor)).toEqual({ id: 1 });
    expect(mocks.execute.mock.calls[1]).toEqual(['UPDATE inventory_items SET archived = 1 WHERE id = ?', [1]]);
    expect(mocks.execute.mock.calls.some(([sql]) => /DELETE/i.test(sql))).toBe(false);
    expect(mocks.execute.mock.calls[2][0]).toContain('INSERT INTO audit_logs');
    expect(mocks.commit).toHaveBeenCalledOnce();
  });
  it('rejects missing or archived equipment before stock changes', async () => {
    mocks.execute.mockResolvedValueOnce([[]]);
    expect((await moveEquipmentStock({ item_id: 1, direction: 'out', quantity: 1, reason: 'Pinjam', organization: 'OSIS' }, actor)).error).toContain('tidak ditemukan');
    expect(mocks.execute).toHaveBeenCalledOnce();
    expect(mocks.rollback).toHaveBeenCalledOnce();
  });
  it('uses aggregate existing stock for a loan without losing old batch history', async () => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'equipment' }]])
      .mockResolvedValueOnce([[{ id: 10, quantity: 2 }, { id: 11, quantity: 4 }]]);
    expect(await moveEquipmentStock({ item_id: 1, direction: 'out', quantity: 5, reason: 'Pinjam kegiatan', organization: 'OSIS' }, actor)).toEqual({ id: 1 });
    const updates = mocks.execute.mock.calls.filter(([sql]) => sql.startsWith('UPDATE inventory_batches'));
    expect(updates.map((call) => call[1])).toEqual([[0, 10], [1, 11]]);
    const ledger = mocks.execute.mock.calls.filter(([sql]) => sql.startsWith('INSERT INTO inventory_movements'));
    expect(ledger.map((call) => call[1][2])).toEqual([2, 3]);
    expect(ledger[0][1][3]).toContain('Organisasi: OSIS');
    expect(mocks.commit).toHaveBeenCalledOnce();
  });
  it('rejects outgoing stock greater than total before writing', async () => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'equipment' }]]).mockResolvedValueOnce([[{ id: 10, quantity: 2 }]]);
    expect((await moveEquipmentStock({ item_id: 1, direction: 'out', quantity: 3, reason: 'Pinjam', organization: '' }, actor)).error).toBe('Total stok tidak mencukupi.');
    expect(mocks.execute).toHaveBeenCalledTimes(2);
    expect(mocks.rollback).toHaveBeenCalledOnce();
  });
  it('creates internal total stock on first receipt and records the return', async () => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'equipment' }]]).mockResolvedValueOnce([[]]);
    expect(await moveEquipmentStock({ item_id: 1, direction: 'in', quantity: 3, reason: 'Pengembalian', organization: 'OSIS' }, actor)).toEqual({ id: 1 });
    expect(mocks.execute.mock.calls[3][1]).toEqual([3, 9]);
    expect(mocks.execute.mock.calls[4][1][3]).toBe('Pengembalian\nOrganisasi: OSIS');
  });
  it('creates opening equipment stock and its ledger in the item transaction', async () => {
    expect(await saveInventoryItem({ ...item, id: undefined, kind: 'equipment', initial_stock: 7 }, actor)).toEqual({ id: 9 });
    expect(mocks.execute.mock.calls[1][0]).toContain('INSERT INTO inventory_batches');
    expect(mocks.execute.mock.calls[2][1][2]).toBe(7);
    expect(mocks.execute.mock.calls[3][0]).toContain('INSERT INTO audit_logs');
  });
  it('locks the batch and commits stock, ledger and audit together', async () => {
    mocks.execute.mockResolvedValueOnce([[{ quantity: 5, kind: 'medicine', expiry_date: '2099-01-01' }]]);
    expect(await moveInventoryStock(move, actor)).toEqual({ id: 9 });
    expect(mocks.execute.mock.calls[0][0]).toContain('FOR UPDATE');
    expect(mocks.execute.mock.calls[0][0]).toContain('DATE_FORMAT');
    expect(mocks.execute.mock.calls[1]).toEqual(['UPDATE inventory_batches SET quantity = ? WHERE id = ?', [2, 1]]);
    expect(mocks.execute.mock.calls[2][0]).toContain('INSERT INTO inventory_movements');
    expect(mocks.execute.mock.calls[3][0]).toContain('INSERT INTO audit_logs');
    expect(mocks.execute.mock.calls[3][1]).toContain('hash');
    expect(mocks.commit).toHaveBeenCalledOnce();
    expect(mocks.commit.mock.invocationCallOrder[0]).toBeGreaterThan(mocks.execute.mock.invocationCallOrder[3]);
    expect(mocks.rollback).not.toHaveBeenCalled();
    expect(mocks.release).toHaveBeenCalledOnce();
  });
  it.each([
    [[], 'Batch tidak ditemukan.'],
    [[{ quantity: 2, kind: 'equipment', expiry_date: null }], 'Stok batch tidak mencukupi.'],
    [[{ quantity: 5, kind: 'medicine', expiry_date: '2020-01-01' }], 'Obat kedaluwarsa'],
    [[{ quantity: 5, kind: 'medicine', expiry_date: null }], 'Obat kedaluwarsa'],
  ])('rolls back expected errors without writing', async (rows, message) => {
    mocks.execute.mockResolvedValueOnce([rows]);
    expect((await moveInventoryStock(move, actor)).error).toContain(message);
    expect(mocks.execute).toHaveBeenCalledOnce();
    expect(mocks.rollback).toHaveBeenCalledOnce();
    expect(mocks.commit).not.toHaveBeenCalled();
    expect(mocks.release).toHaveBeenCalledOnce();
  });
  it('permits expired medicine disposal and records its purpose', async () => {
    mocks.execute.mockResolvedValueOnce([[{ quantity: 5, kind: 'medicine', expiry_date: '2020-01-01' }]]);
    expect(await moveInventoryStock({ ...move, purpose: 'disposal' }, actor)).toEqual({ id: 9 });
    expect(mocks.execute.mock.calls[2][1]).toContain('disposal');
  });
  it('rejects batch stock exceeding the cap', async () => {
    mocks.execute.mockResolvedValueOnce([[{ quantity: 1_000_000_000, kind: 'equipment', expiry_date: null }]]);
    expect((await moveInventoryStock({ ...move, direction: 'in' }, actor)).error).toContain('melebihi batas');
    expect(mocks.rollback).toHaveBeenCalledOnce();
  });
  it('rethrows unexpected audit errors after rollback', async () => {
    const failure = new Error('audit unavailable');
    mocks.execute.mockResolvedValueOnce([[{ quantity: 5, kind: 'equipment', expiry_date: null }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]).mockResolvedValueOnce([{ insertId: 9 }]).mockRejectedValueOnce(failure);
    await expect(moveInventoryStock(move, actor)).rejects.toBe(failure);
    expect(mocks.rollback).toHaveBeenCalledOnce();
    expect(mocks.commit).not.toHaveBeenCalled();
    expect(mocks.release).toHaveBeenCalledOnce();
  });
  it.each([0, 5])('creates batch with %i opening quantity and correct ledger count', async (quantity) => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'medicine' }]]);
    expect(await createInventoryBatch({ ...batch, initial_quantity: quantity }, actor)).toEqual({ id: 9 });
    const ledger = mocks.execute.mock.calls.filter(([sql]) => sql.includes('INSERT INTO inventory_movements'));
    expect(ledger).toHaveLength(quantity > 0 ? 1 : 0);
    expect(mocks.execute.mock.calls[0][0]).toContain('FOR UPDATE');
    expect(mocks.commit).toHaveBeenCalledOnce();
  });
  it('requires expiry for medicine and handles missing item', async () => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'medicine' }]]);
    expect((await createInventoryBatch({ ...batch, expiry_date: null }, actor)).error).toContain('kedaluwarsa wajib');
    mocks.execute.mockResolvedValueOnce([[]]);
    expect((await createInventoryBatch(batch, actor)).error).toBe('Barang tidak ditemukan.');
    expect(mocks.rollback).toHaveBeenCalledTimes(2);
  });
  it('rejects kind changes regardless of stock', async () => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'equipment' }]]);
    expect((await saveInventoryItem(item, actor)).error).toContain('tidak dapat diubah');
    expect(mocks.execute).toHaveBeenCalledOnce();
    expect(mocks.rollback).toHaveBeenCalledOnce();
  });
  it('updates metadata without changing kind and audits before commit', async () => {
    mocks.execute.mockResolvedValueOnce([[{ kind: 'medicine' }]]);
    expect(await saveInventoryItem(item, actor)).toEqual({ id: 1 });
    expect(mocks.execute.mock.calls[1][0]).toContain('UPDATE inventory_items');
    expect(mocks.execute.mock.calls[2][0]).toContain('INSERT INTO audit_logs');
    expect(mocks.commit.mock.invocationCallOrder[0]).toBeGreaterThan(mocks.execute.mock.invocationCallOrder[2]);
  });
  it('rolls back batch creation if its opening ledger fails', async () => {
    const failure = new Error('ledger unavailable');
    mocks.execute.mockResolvedValueOnce([[{ kind: 'medicine' }]])
      .mockResolvedValueOnce([{ insertId: 9 }]).mockRejectedValueOnce(failure);
    await expect(createInventoryBatch(batch, actor)).rejects.toBe(failure);
    expect(mocks.rollback).toHaveBeenCalledOnce();
    expect(mocks.commit).not.toHaveBeenCalled();
    expect(mocks.release).toHaveBeenCalledOnce();
  });
  it('handles missing edited items explicitly', async () => {
    mocks.execute.mockResolvedValueOnce([[]]);
    expect(await saveInventoryItem(item, actor)).toEqual({ error: 'Barang tidak ditemukan.' });
  });
  it('reports only duplicate errors and rethrows unknown DB failures', async () => {
    mocks.execute.mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });
    expect(await saveInventoryItem({ ...item, id: undefined }, actor)).toEqual({ error: 'Kode barang sudah digunakan.' });
    mocks.execute.mockResolvedValueOnce([[{ kind: 'medicine' }]]).mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });
    expect(await createInventoryBatch(batch, actor)).toEqual({ error: 'Nomor batch sudah digunakan untuk barang ini.' });
    const failure = { code: 'ER_ACCESS_DENIED_ERROR' };
    mocks.execute.mockRejectedValueOnce(failure);
    await expect(saveInventoryItem({ ...item, id: undefined }, actor)).rejects.toBe(failure);
    expect(mocks.rollback).toHaveBeenCalledTimes(3);
  });
});

describe('inventory reads', () => {
  it('normalizes SUM stock to number and includes all batches', async () => {
    mocks.query.mockResolvedValueOnce([{ ...item, id: 1, stock: '12' }]);
    expect((await listInventoryItems())[0].stock).toBe(12);
    expect(mocks.query.mock.calls[0][0]).toContain('SUM(quantity)');
    expect(mocks.query.mock.calls[0][0]).not.toContain('expiry_date');
  });
  it('returns null for absent or invalid IDs', async () => {
    mocks.one.mockResolvedValueOnce(null);
    expect(await getInventoryDetails(1)).toBeNull();
    expect(await getInventoryDetails(1.2)).toBeNull();
    expect(mocks.one).toHaveBeenCalledOnce();
  });
  it('selects date strings and WIB DATETIME strings using DATE_FORMAT', async () => {
    mocks.one.mockResolvedValueOnce({ ...item, id: 1 });
    mocks.query.mockResolvedValueOnce([{ id: 2, expiry_date: '2099-01-01', received_date: '2026-12-18' }]).mockResolvedValueOnce([]);
    expect((await getInventoryDetails(1))?.batches[0].expiry_date).toBe('2099-01-01');
    expect(mocks.query.mock.calls[0][0]).toContain("DATE_FORMAT(received_date, '%Y-%m-%d')");
    expect(mocks.query.mock.calls[1][0]).toContain("DATE_FORMAT(m.created_at, '%Y-%m-%d %H:%i:%s')");
  });
});
