import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/lib/db', () => ({ query: mocks.query, one: vi.fn() }));
import { searchAdminContents } from '@/lib/data';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.query.mockResolvedValue([]);
});

describe('searchAdminContents', () => {
  it('searches every admin area including inventory, members, attendance and positions', async () => {
    await searchAdminContents('tandu');
    const sql = mocks.query.mock.calls.map(([statement]) => String(statement)).join('\n');
    for (const table of ['articles', 'media', 'activities', 'galleries', 'inventory_items', 'members', 'attendance_sessions', 'org_positions']) {
      expect(sql).toContain(table);
    }
    expect(mocks.query).toHaveBeenCalledTimes(8);
  });

  it('excludes archived inventory and escapes wildcard characters', async () => {
    await searchAdminContents('100%_x');
    const inventoryCall = mocks.query.mock.calls.find(([statement]) => String(statement).includes('inventory_items'));
    expect(String(inventoryCall?.[0])).toContain('archived = 0');
    expect(inventoryCall?.[1]).toEqual(Array(6).fill('%100\\%\\_x%'));
  });

  it('trims and caps the search term', async () => {
    await searchAdminContents(`  ${'a'.repeat(150)}  `);
    const params = mocks.query.mock.calls[0][1] as string[];
    expect(params[0]).toBe(`%${'a'.repeat(100)}%`);
  });
});
