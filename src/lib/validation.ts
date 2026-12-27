import { z } from 'zod';

const trimmed = (max: number) => z.string().trim().max(max);

const mediaReferencePattern = /^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/;

export const articleSchema = z.object({
  title: trimmed(200).min(3, 'Judul minimal 3 karakter'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,255}$/, 'Slug hanya huruf kecil, angka, dan tanda hubung'),
  excerpt: trimmed(500),
  content: z.string().max(200_000),
  category: trimmed(50),
  tags: trimmed(500),
  status: z.enum(['draft', 'published', 'scheduled']),
  published_at: z.string().trim().max(32),
  featured_image: z.union([z.literal(''), z.string().regex(mediaReferencePattern, 'Gambar tidak valid')]),
}).superRefine((value, ctx) => {
  if (value.status === 'draft') return;
  const when = parseLocalDateTime(value.published_at);
  if (value.status === 'scheduled') {
    if (!when) {
      ctx.addIssue({ code: 'custom', path: ['published_at'], message: 'Jadwal terbit wajib diisi untuk artikel terjadwal' });
      return;
    }
    if (when.getTime() <= Date.now()) {
      ctx.addIssue({ code: 'custom', path: ['published_at'], message: 'Jadwal terbit harus di masa mendatang' });
    }
    return;
  }
  // Status "published" dengan tanggal masa depan tidak akan tampil di situs karena
  // query publik mensyaratkan published_at <= NOW(). Arahkan admin ke status terjadwal.
  if (when && when.getTime() > Date.now()) {
    ctx.addIssue({
      code: 'custom',
      path: ['published_at'],
      message: 'Tanggal terbit masih di masa mendatang. Gunakan status "Terbit nanti" agar artikel tampil otomatis.',
    });
  }
});

const dateOnly = (message: string) =>
  z.string().trim().refine((value) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, message);

export const gallerySchema = z
  .object({
    title: trimmed(200).min(3, 'Judul minimal 3 karakter'),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]{3,255}$/, 'Slug hanya huruf kecil, angka, dan tanda hubung'),
    cover: z.union([z.literal(''), z.string().regex(mediaReferencePattern, 'Sampul tidak valid')]),
    photos: z.string().max(20_000),
    event_date: dateOnly('Tanggal kegiatan tidak valid'),
    published: z.enum(['0', '1']),
  })
  .superRefine((value, ctx) => {
    const photos = value.photos.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!photos.length) {
      ctx.addIssue({ code: 'custom', path: ['photos'], message: 'Tambahkan minimal satu foto album' });
      return;
    }
    if (photos.length > 60) {
      ctx.addIssue({ code: 'custom', path: ['photos'], message: 'Maksimal 60 foto per album' });
      return;
    }
    const invalid = photos.find((photo) => !mediaReferencePattern.test(photo));
    if (invalid) {
      ctx.addIssue({ code: 'custom', path: ['photos'], message: 'Daftar foto berisi referensi media yang tidak valid' });
    }
  });

export const settingsSchema = z.object({
  site_title: trimmed(255).min(1),
  site_description: trimmed(500),
  vision: z.string().max(2000),
  mission: z.string().max(4000),
  contact_email: z.union([z.literal(''), z.string().email().max(255)]),
  contact_phone: trimmed(50),
  contact_address: trimmed(500),
  social_instagram: z.union([z.literal(''), z.string().url().max(500)]),
  social_facebook: z.union([z.literal(''), z.string().url().max(500)]),
  social_youtube: z.union([z.literal(''), z.string().url().max(500)]),
  home_gallery: z.string().max(4000),
  home_slideshow: z.string().max(4000),
});

export const memberSchema = z.object({
  name: trimmed(255).min(1, 'Nama wajib diisi'),
  class_name: trimmed(100),
  position: trimmed(100),
  status: z.enum(['active', 'inactive']),
  join_date: z.string().trim().refine((value) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Tanggal bergabung tidak valid'),
  tenure_start: dateOnly('Awal masa jabatan tidak valid'),
  tenure_end: dateOnly('Akhir masa jabatan tidak valid'),
}).refine((value) => !value.tenure_start || !value.tenure_end || value.tenure_end >= value.tenure_start, {
  message: 'Akhir masa jabatan tidak boleh sebelum awal',
  path: ['tenure_end'],
});

export const orgPositionSchema = z.object({
  group_key: trimmed(30).min(1, 'Kelompok wajib diisi').regex(/^[a-zA-Z0-9_-]+$/, 'Kelompok tidak valid'),
  title: trimmed(100).min(1, 'Jabatan wajib diisi'),
  name: trimmed(255).min(1, 'Nama wajib diisi'),
  avatar_url: z.union([z.literal(''), z.string().regex(mediaReferencePattern, 'Avatar tidak valid')]),
  sort_order: z.coerce.number().int().min(-100000).max(100000),
});

export const activitySchema = z
  .object({
    title: trimmed(200).min(3, 'Judul minimal 3 karakter'),
    summary: trimmed(500),
    location: trimmed(255),
    starts_at: z.string().trim().min(1, 'Waktu mulai wajib diisi'),
    ends_at: z.string().trim(),
    published: z.enum(['0', '1']),
    gallery_id: z.union([z.literal(''), z.string().regex(/^\d+$/, 'Album tidak valid')]).default(''),
  })
  .superRefine((value, ctx) => {
    const start = parseLocalDateTime(value.starts_at);
    if (!start) {
      ctx.addIssue({ code: 'custom', path: ['starts_at'], message: 'Waktu mulai tidak valid' });
      return;
    }
    if (!value.ends_at) return;
    const end = parseLocalDateTime(value.ends_at);
    if (!end) {
      ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'Waktu selesai tidak valid' });
      return;
    }
    if (end.getTime() < start.getTime()) {
      ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'Waktu selesai tidak boleh sebelum waktu mulai' });
    }
  });

export const adminUsernameSchema = z.string().trim().min(3, 'Username minimal 3 karakter').max(100).regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung');

export const passwordSchema = z
  .object({
    current: z.string().min(1).max(200),
    next: z.string().min(12, 'Password baru minimal 12 karakter').max(200),
    confirm: z.string().max(200),
  })
  .refine((d) => d.next === d.confirm, { message: 'Konfirmasi password tidak cocok', path: ['confirm'] });

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const JAKARTA_OFFSET_MINUTES = 7 * 60;

/**
 * Mengurai nilai input `datetime-local` sebagai waktu Asia/Jakarta (UTC+7, tanpa DST)
 * dan mengembalikan instan absolut. Validasi ketat menolak tanggal liar seperti 2025-02-31.
 * Pool MySQL memakai `timezone: '+07:00'`, sehingga instan ini ditulis/dibaca konsisten
 * sebagai jam WIB apa pun zona waktu server.
 */
export function parseLocalDateTime(value: string): Date | null {
  const match = LOCAL_DATETIME.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  const hour = Number(h);
  const minute = Number(mi);
  const second = Number(s ?? '0');
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return null;

  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second) - JAKARTA_OFFSET_MINUTES * 60_000;
  const date = new Date(utcMs);
  if (Number.isNaN(date.getTime())) return null;

  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return date;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 255);
}
