import { afterEach, describe, expect, it, vi } from 'vitest';
import { hashIp } from '@/lib/request';

afterEach(() => {
  vi.useRealTimers();
});

describe('hashIp', () => {
  it('rotates the daily salt at Jakarta midnight, not UTC midnight', () => {
    vi.useFakeTimers();
    process.env.IP_HASH_SALT = 'test-salt';

    // 16:59 UTC = 23:59 WIB pada 17 Desember.
    vi.setSystemTime(new Date('2026-12-17T16:59:00Z'));
    const beforeMidnight = hashIp('203.0.113.7');

    // 17:01 UTC = 00:01 WIB pada 18 Desember.
    vi.setSystemTime(new Date('2026-12-17T17:01:00Z'));
    const afterMidnight = hashIp('203.0.113.7');

    expect(beforeMidnight).not.toBe(afterMidnight);
    expect(beforeMidnight).toHaveLength(64);
  });

  it('is stable within the same Jakarta day', () => {
    vi.useFakeTimers();
    process.env.IP_HASH_SALT = 'test-salt';
    vi.setSystemTime(new Date('2026-12-18T01:00:00Z'));
    const first = hashIp('203.0.113.7');
    vi.setSystemTime(new Date('2026-12-18T15:00:00Z'));
    expect(hashIp('203.0.113.7')).toBe(first);
  });
});
