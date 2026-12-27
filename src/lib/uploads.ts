import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION = 2000;

export function uploadDir(): string {
  return process.env.UPLOAD_DIR?.trim() || path.join(process.cwd(), 'storage', 'uploads');
}

export function detectImageMime(buf: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return 'image/png';
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP')
    return 'image/webp';
  return null;
}

export type SavedImage = { filename: string; width: number; height: number; size: number; originalName: string };

/** Validasi magic bytes, lalu decode dan re-encode ke WebP (menghapus EXIF dan konten tersembunyi). */
export async function saveImage(input: Buffer, originalName: string): Promise<SavedImage> {
  if (input.length === 0 || input.length > MAX_UPLOAD_BYTES) throw new Error('size');
  if (!detectImageMime(input)) throw new Error('type');

  const { data, info } = await sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const filename = `${randomUUID()}.webp`;
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), data, { flag: 'wx' });

  return {
    filename,
    width: info.width,
    height: info.height,
    size: data.length,
    originalName: originalName.replace(/[^\w.\- ]/g, '').slice(0, 255),
  };
}

export async function readUpload(filename: string): Promise<Buffer> {
  return readFile(path.join(uploadDir(), filename));
}

export async function makeUploadThumbnail(input: Buffer): Promise<Buffer> {
  return sharp(input, { limitInputPixels: 40_000_000 })
    .resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
}

export async function deleteUpload(filename: string): Promise<void> {
  await unlink(path.join(uploadDir(), filename)).catch(() => undefined);
}
