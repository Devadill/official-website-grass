import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { detectImageMime, saveImage } from '@/lib/uploads';

describe('image uploads', () => {
  let uploadDir: string;
  let previousUploadDir: string | undefined;

  beforeEach(async () => {
    previousUploadDir = process.env.UPLOAD_DIR;
    uploadDir = await mkdtemp(path.join(tmpdir(), 'pmr-upload-test-'));
    process.env.UPLOAD_DIR = uploadDir;
  });

  afterEach(async () => {
    if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousUploadDir;
    await rm(uploadDir, { recursive: true, force: true });
  });

  it('recognizes only supported image signatures', () => {
    expect(detectImageMime(Buffer.from([0xff, 0xd8, 0xff]))).toBe('image/jpeg');
    expect(detectImageMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(detectImageMime(Buffer.from('not an image'))).toBeNull();
  });

  it('re-encodes accepted images as WebP', async () => {
    const input = await sharp({
      create: { width: 8, height: 8, channels: 3, background: { r: 20, g: 40, b: 60 } },
    })
      .png()
      .toBuffer();

    const saved = await saveImage(input, 'test.png');
    const output = await readFile(path.join(uploadDir, saved.filename));

    expect(saved.filename).toMatch(/^[a-f0-9-]{36}\.webp$/);
    await expect(sharp(output).metadata()).resolves.toMatchObject({ format: 'webp' });
  });
});
