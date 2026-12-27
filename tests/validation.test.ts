import { describe, expect, it } from 'vitest';
import { slugify } from '@/lib/validation';

describe('slugify', () => {
  it('normalizes accents and punctuation into URL-safe slugs', () => {
    expect(slugify('Aksi Kemanusiaan: Donasi!')).toBe('aksi-kemanusiaan-donasi');
    expect(slugify('  Cinta & Peduli  ')).toBe('cinta-peduli');
  });
});
