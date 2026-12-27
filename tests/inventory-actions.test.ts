import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), clientIp: vi.fn(), hashIp: vi.fn(), save: vi.fn(), batch: vi.fn(), move: vi.fn(), archive: vi.fn(), equipment: vi.fn(), revalidate: vi.fn() }));
vi.mock('@/lib/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/request', () => ({ clientIp: mocks.clientIp, hashIp: mocks.hashIp }));
vi.mock('@/lib/inventory', () => ({ saveInventoryItem: mocks.save, createInventoryBatch: mocks.batch, moveInventoryStock: mocks.move, archiveInventoryItem: mocks.archive, moveEquipmentStock: mocks.equipment }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
import { archiveItemAction, moveEquipmentAction, moveStockAction, saveBatchAction, saveItemAction } from '@/app/admin/inventaris/actions';

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: 2 });
  mocks.clientIp.mockResolvedValue('unknown');
  mocks.hashIp.mockReturnValue('hashed');
  mocks.save.mockResolvedValue({ id: 1 });
  mocks.batch.mockResolvedValue({ id: 1 });
  mocks.move.mockResolvedValue({ id: 1 });
  mocks.archive.mockResolvedValue({ id: 1 });
  mocks.equipment.mockResolvedValue({ id: 1 });
});

describe('inventory server actions', () => {
  it.each([saveItemAction, saveBatchAction, moveStockAction, archiveItemAction, moveEquipmentAction])('authenticates before input validation or writes', async (action) => {
    const denied = new Error('denied');
    mocks.requireUser.mockRejectedValueOnce(denied);
    await expect(action(undefined, new FormData())).rejects.toBe(denied);
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.batch).not.toHaveBeenCalled();
    expect(mocks.move).not.toHaveBeenCalled();
    expect(mocks.archive).not.toHaveBeenCalled();
    expect(mocks.equipment).not.toHaveBeenCalled();
    expect(mocks.clientIp).not.toHaveBeenCalled();
  });
  it.each([saveItemAction, saveBatchAction, moveStockAction, archiveItemAction, moveEquipmentAction])('returns invalid-input errors without queries', async (action) => {
    expect((await action(undefined, new FormData()))?.error).toBeTruthy();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.batch).not.toHaveBeenCalled();
    expect(mocks.move).not.toHaveBeenCalled();
  });
  it('saves equipment opening total without requiring a minimum field', async () => {
    expect((await saveItemAction(undefined, form({ code: 'E-1', name: 'Tandu', kind: 'equipment', category: 'P3K', unit: 'unit', initial_stock: '5' })))?.ok).toBeTruthy();
    expect(mocks.save.mock.calls[0][0]).toMatchObject({ initial_stock: 5, min_stock: 0 });
  });
  it('archives and records simple equipment movement through authenticated actions', async () => {
    expect((await archiveItemAction(undefined, form({ id: '1' })))?.ok).toBeTruthy();
    expect((await moveEquipmentAction(undefined, form({ item_id: '1', direction: 'out', quantity: '2', reason: 'Pinjam', organization: 'OSIS' })))?.ok).toBeTruthy();
    expect(mocks.equipment.mock.calls[0][0]).toMatchObject({ quantity: 2, organization: 'OSIS' });
  });
  it('saves an item with actor hash in the transaction context', async () => {
    const result = await saveItemAction(undefined, form({ code: 'M-1', name: 'Obat', kind: 'medicine', category: 'P3K', unit: 'tablet', min_stock: '0', medicine_type: 'Tablet', usage_notes: 'Sesuai label' }));
    expect(result?.ok).toBeTruthy();
    expect(mocks.save.mock.calls[0][1]).toEqual({ userId: 2, ipHash: 'hashed' });
    expect(mocks.requireUser.mock.invocationCallOrder[0]).toBeLessThan(mocks.save.mock.invocationCallOrder[0]);
    expect(mocks.revalidate).toHaveBeenCalledWith('/admin/inventaris');
    expect(mocks.revalidate).toHaveBeenCalledWith('/admin/inventaris/[id]', 'page');
  });
  it('creates a batch with zero quantity, not an edit', async () => {
    expect((await saveBatchAction(undefined, form({ item_id: '1', batch_number: 'B1', received_date: '2026-12-18', initial_quantity: '0' })))?.ok).toBeTruthy();
    expect(mocks.batch.mock.calls[0][0]).toMatchObject({ initial_quantity: 0, expiry_date: null });
  });
  it('returns expected transaction errors without revalidation', async () => {
    mocks.move.mockResolvedValueOnce({ error: 'Stok batch tidak mencukupi.' });
    expect(await moveStockAction(undefined, form({ batch_id: '1', direction: 'out', quantity: '5', reason: 'Dipakai', purpose: 'use' })))
      .toEqual({ error: 'Stok batch tidak mencukupi.' });
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
  it('does not swallow unexpected persistence errors', async () => {
    const failure = new Error('database unavailable');
    mocks.move.mockRejectedValueOnce(failure);
    await expect(moveStockAction(undefined, form({ batch_id: '1', direction: 'out', quantity: '5', reason: 'Dibuang', purpose: 'disposal' }))).rejects.toBe(failure);
  });
});
