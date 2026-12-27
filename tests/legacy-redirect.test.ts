import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET } from '../src/app/artikel-detail.php/route';

describe('legacy article detail redirect', () => {
  it('moves the legacy slug into the path without keeping the query string', () => {
    const response = GET(new NextRequest('https://example.test/artikel-detail.php?slug=aksi-pmr'));

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('/artikel/aksi-pmr');
  });

  it('returns not found when the slug is missing or invalid', () => {
    expect(GET(new NextRequest('https://example.test/artikel-detail.php')).status).toBe(404);
    expect(GET(new NextRequest('https://example.test/artikel-detail.php?slug=invalid%2Fpath')).status).toBe(404);
  });
});
