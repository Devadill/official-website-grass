import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ exec: vi.fn(), clientIp: vi.fn() }));
vi.mock('@/lib/db', () => ({ exec: mocks.exec }));
vi.mock('@/lib/request', () => ({ clientIp: mocks.clientIp, hashIp: () => 'hashed' }));
import { audit } from '@/lib/audit';

afterEach(() => {
  vi.resetAllMocks();
});

describe('audit', () => {
  it('truncates details to the audit_logs.details column width', async () => {
    mocks.clientIp.mockResolvedValue('unknown');
    await audit(1, 'settings_update', 'settings', '1', 'x'.repeat(1500));
    const params = mocks.exec.mock.calls[0][1] as unknown[];
    expect(String(params[4])).toHaveLength(1000);
  });

  it('keeps short details unchanged', async () => {
    mocks.clientIp.mockResolvedValue('unknown');
    await audit(1, 'article_update', 'article', '7');
    expect(mocks.exec.mock.calls[0][1]).toEqual([1, 'article_update', 'article', '7', '', 'hashed']);
  });
});
