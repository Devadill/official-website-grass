import { describe, expect, it } from 'vitest';
import { extractMediaFilenames } from '@/lib/media-usages';

describe('extractMediaFilenames', () => {
  it('collects unique canonical media paths and ignores non-media references', () => {
    const filename = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp';
    expect(extractMediaFilenames([
      `/media/${filename}`,
      `<img src="/media/${filename}">`,
      '/media/not-a-managed-image.png',
      'https://example.test/image.webp',
    ])).toEqual([filename]);
  });
});
