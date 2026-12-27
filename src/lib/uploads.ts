import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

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

function r2Enabled(): boolean {
  return process.env.R2_ENABLED === '1';
}

function r2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const endpoint = process.env.R2_ENDPOINT?.trim() || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  if (!accessKeyId || !secretAccessKey || !endpoint) throw new Error('r2-config');
  return new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function r2Bucket(): string {
  const bucket = process.env.R2_BUCKET?.trim();
  if (!bucket) throw new Error('r2-config');
  return bucket;
}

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
  const localPath = path.join(dir, filename);
  await writeFile(localPath, data, { flag: 'wx' });

  if (r2Enabled()) {
    try {
      await r2Client().send(new PutObjectCommand({
        Bucket: r2Bucket(),
        Key: filename,
        Body: data,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000, immutable',
      }));
      const head = await r2Client().send(new HeadObjectCommand({ Bucket: r2Bucket(), Key: filename }));
      if (head.ContentLength !== data.length) throw new Error('r2-verification');
    } catch (error) {
      try {
        await r2Client().send(new DeleteObjectCommand({ Bucket: r2Bucket(), Key: filename }));
      } catch {}
      await unlink(localPath).catch(() => undefined);
      throw error;
    }
  }

  return {
    filename,
    width: info.width,
    height: info.height,
    size: data.length,
    originalName: originalName.replace(/[^\w.\- ]/g, '').slice(0, 255),
  };
}

export async function readUpload(filename: string): Promise<Buffer> {
  if (r2Enabled()) {
    try {
      const response = await r2Client().send(new GetObjectCommand({ Bucket: r2Bucket(), Key: filename }));
      if (response.Body) {
        const chunks: Uint8Array[] = [];
        for await (const chunk of response.Body as AsyncIterable<Uint8Array>) chunks.push(chunk);
        return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
      }
    } catch {
      // Rollback lokal: R2 boleh sementara gagal tanpa memutus URL media.
    }
  }
  return readFile(path.join(uploadDir(), filename));
}

export async function makeUploadThumbnail(input: Buffer): Promise<Buffer> {
  return sharp(input, { limitInputPixels: 40_000_000 })
    .resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
}

export async function deleteUpload(filename: string): Promise<void> {
  if (r2Enabled()) {
    await r2Client().send(new DeleteObjectCommand({ Bucket: r2Bucket(), Key: filename })).catch(() => undefined);
  }
  await unlink(path.join(uploadDir(), filename)).catch(() => undefined);
}
