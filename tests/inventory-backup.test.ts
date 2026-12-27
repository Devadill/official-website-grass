import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ query: vi.fn(), mkdir: vi.fn(), writeFile: vi.fn(), readdir: vi.fn() }));
vi.mock('@/lib/db', () => ({ pool: { query: mocks.query } }));
vi.mock('node:fs/promises', () => ({ ...mocks, stat: vi.fn(), unlink: vi.fn() }));
import { writeBackup } from '@/lib/backup';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.query.mockResolvedValue([[]]);
  mocks.readdir.mockResolvedValue([]);
});
it('includes all inventory tables in the generated backup in FK order', async () => {
  await writeBackup();
  const dump = mocks.writeFile.mock.calls[0][1] as string;
  for (const table of ['inventory_items', 'inventory_batches', 'inventory_movements']) {
    expect(mocks.query).toHaveBeenCalledWith(`SELECT * FROM \`${table}\``);
    expect(dump).toContain(`DELETE FROM \`${table}\`;`);
  }
  expect(dump.indexOf('DELETE FROM `inventory_items`')).toBeLessThan(dump.indexOf('DELETE FROM `inventory_batches`'));
  expect(dump.indexOf('DELETE FROM `inventory_batches`')).toBeLessThan(dump.indexOf('DELETE FROM `inventory_movements`'));
  expect(dump).toContain('SET FOREIGN_KEY_CHECKS = 0;');
});
