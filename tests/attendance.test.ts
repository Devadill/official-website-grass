import { describe, expect, it } from 'vitest';
import { attendanceTokenHash } from '@/lib/attendance';
import { appOrigin } from '@/lib/urls';

describe('attendanceTokenHash', () => {
  it('returns a one-way fixed-length digest for the raw QR token', () => {
    const first = attendanceTokenHash('opaque-qr-token');
    expect(first).toHaveLength(64);
    expect(first).not.toContain('opaque-qr-token');
    expect(attendanceTokenHash('opaque-qr-token')).toBe(first);
    expect(attendanceTokenHash('another-token')).not.toBe(first);
  });
});

describe('appOrigin', () => {
  it('uses valid local hosts including development ports', () => {
    expect(appOrigin(undefined, 'localhost:3000', null, false)).toBe('http://localhost:3000');
    expect(appOrigin(undefined, 'pmr.test', null, false)).toBe('http://pmr.test');
    expect(appOrigin(undefined, '192.168.1.12:3000', null, false)).toBe('http://192.168.1.12:3000');
  });

  it('uses the forwarded scheme for proxied requests and HTTPS by default in production', () => {
    expect(appOrigin(undefined, 'pmr.example', 'https', true)).toBe('https://pmr.example');
    expect(appOrigin(undefined, 'pmr.example', null, true)).toBe('https://pmr.example');
  });

  it('prefers configured origin and rejects malformed or injected hosts', () => {
    expect(appOrigin('https://pmr.example/base/path', 'localhost:3000', 'http', false)).toBe('https://pmr.example');
    expect(appOrigin(undefined, 'evil.example/path', null, false)).toBe('');
    expect(appOrigin(undefined, 'evil.example,other.example', null, false)).toBe('');
  });
});
