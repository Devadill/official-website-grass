import { describe, expect, it } from 'vitest';
import { getSiteBaseUrl } from '@/lib/site-url';

describe('getSiteBaseUrl', () => {
  it('uses the configured origin and rejects invalid schemes', () => {
    expect(getSiteBaseUrl('https://pmr.example/path', true)).toBe('https://pmr.example');
    expect(() => getSiteBaseUrl('javascript:alert(1)', true)).toThrow('HTTP atau HTTPS');
  });

  it('fails closed in production when the public URL is missing', () => {
    expect(() => getSiteBaseUrl(undefined, true)).toThrow('wajib diatur di production');
    expect(getSiteBaseUrl(undefined, false)).toBe('http://localhost:3000');
  });
});
