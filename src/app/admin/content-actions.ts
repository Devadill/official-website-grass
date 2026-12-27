'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { hitRateLimit } from '@/lib/rate-limit';
import { audit } from '@/lib/audit';
import { exec, one } from '@/lib/db';
import { articleSchema, settingsSchema, slugify, parseLocalDateTime } from '@/lib/validation';
import { mediaInUse, getSettingsRaw } from '@/lib/data';
import { deleteUpload, MAX_UPLOAD_BYTES, saveImage } from '@/lib/uploads';
import { validateMediaReferences } from '@/lib/media-security';
import { syncMediaUsages } from '@/lib/media-usages';
import type { FormState } from './actions';

function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}

export async function saveArticleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = fields(formData);
  const id = raw.id ? Number.parseInt(raw.id, 10) : null;

  const parsed = articleSchema.safeParse({
    title: raw.title ?? '',
    slug: raw.slug ? raw.slug : slugify(raw.title ?? ''),
    excerpt: raw.excerpt ?? '',
    content: raw.content ?? '',
    category: raw.category ?? '',
    tags: raw.tags ?? '',
    status: raw.status === 'published' ? 'published' : raw.status === 'scheduled' ? 'scheduled' : 'draft',
    published_at: raw.published_at ?? '',
    featured_image: raw.featured_image ?? '',
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' };
  const a = parsed.data;
  if (!(await validateMediaReferences([a.featured_image]))) return { error: 'Gambar tidak ditemukan atau tidak valid.' };

  const clash = await one<{ id: number }>('SELECT id FROM articles WHERE slug = ? AND id <> ?', [a.slug, id ?? 0]);
  if (clash) return { error: 'Slug sudah dipakai artikel lain.' };

  const publishedAt = parseLocalDateTime(a.published_at) ?? (a.status === 'draft' ? null : new Date());
  const content = a.content;
  const featured = a.featured_image || null;

  if (id) {
    const previous = await one<{
      title: string; excerpt: string; content: string | null; category: string; tags: string;
      status: string; featured_image: string | null; published_at: Date | null;
    }>('SELECT title, excerpt, content, category, tags, status, featured_image, published_at FROM articles WHERE id = ?', [id]);
    if (!previous) return { error: 'Artikel tidak ditemukan.' };
    const changed = previous.title !== a.title || previous.excerpt !== a.excerpt || previous.content !== content
      || previous.category !== a.category || previous.tags !== a.tags || previous.status !== a.status
      || previous.featured_image !== featured || String(previous.published_at ?? '') !== String(publishedAt ?? '');
    if (changed) {
      await exec(
        `INSERT INTO article_revisions (article_id, title, excerpt, content, category, tags, status, featured_image, published_at, saved_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, previous.title, previous.excerpt, previous.content, previous.category, previous.tags, previous.status, previous.featured_image, previous.published_at, user.id],
      );
    }
    await exec(
      `UPDATE articles SET slug=?, title=?, excerpt=?, content=?, category=?, tags=?, status=?, featured_image=?, published_at=?, author_id=COALESCE(author_id, ?) WHERE id=?`,
      [a.slug, a.title, a.excerpt, content, a.category, a.tags, a.status, featured, publishedAt, user.id, id],
    );
    await syncMediaUsages('article', id, [featured, content]);
    await audit(user.id, 'article_update', 'article', String(id));
  } else {
    const res = await exec(
      `INSERT INTO articles (slug, title, excerpt, content, category, tags, status, featured_image, published_at, author_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [a.slug, a.title, a.excerpt, content, a.category, a.tags, a.status, featured, publishedAt, user.id],
    );
    await syncMediaUsages('article', res.insertId, [featured, content]);
    await audit(user.id, 'article_create', 'article', String(res.insertId));
  }
  revalidatePath('/', 'layout');
  redirect('/admin/artikel?saved=1');
}

export async function deleteArticleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number.parseInt(String(formData.get('id') ?? ''), 10);
  if (!Number.isInteger(id) || id <= 0) return;
  await exec('DELETE FROM articles WHERE id = ?', [id]);
  await syncMediaUsages('article', id, []);
  await audit(user.id, 'article_delete', 'article', String(id));
  revalidatePath('/', 'layout');
  redirect('/admin/artikel?deleted=1');
}

/** Menerbitkan artikel terjadwal lebih awal tanpa menunggu jadwalnya. */
export async function publishArticleNowAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number.parseInt(String(formData.get('id') ?? ''), 10);
  if (!Number.isInteger(id) || id <= 0) return;
  const result = await exec(
    "UPDATE articles SET status = 'published', published_at = NOW() WHERE id = ? AND status = 'scheduled'",
    [id],
  );
  if (result.affectedRows > 0) {
    await audit(user.id, 'article_publish_now', 'article', String(id));
    revalidatePath('/', 'layout');
  }
  redirect('/admin/artikel?published=1');
}

export async function uploadMediaAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Pilih file gambar.' };
  if (file.size > MAX_UPLOAD_BYTES) return { error: 'Ukuran file maksimal 5 MB.' };
  const uploadCost = Math.max(1, Math.ceil(file.size / (1024 * 1024)));
  if (!await hitRateLimit(`admin-upload:${user.id}`, 20, 60, uploadCost)) {
    return { error: 'Batas total unggahan per menit tercapai. Coba lagi setelah satu menit.' };
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const saved = await saveImage(buf, file.name);
    await exec(
      'INSERT INTO media (filename, original_name, mime, size, width, height, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [saved.filename, saved.originalName, 'image/webp', saved.size, saved.width, saved.height, user.id],
    );
    await audit(user.id, 'media_upload', 'media', saved.filename);
    revalidatePath('/admin/media');
    return { ok: `Gambar tersimpan: /media/${saved.filename}` };
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'type') return { error: 'Format tidak didukung. Gunakan JPEG, PNG, atau WebP.' };
    if (code === 'size') return { error: 'Ukuran file maksimal 5 MB.' };
    return { error: 'Gagal memproses gambar.' };
  }
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number.parseInt(String(formData.get('id') ?? ''), 10);
  const row = await one<{ filename: string }>('SELECT filename FROM media WHERE id = ?', [id]);
  if (!row) return;
  if (await mediaInUse(row.filename)) redirect('/admin/media?inuse=1');
  // Hapus baris lebih dulu: bila penghapusan berkas gagal, yang tersisa hanya
  // berkas yatim, bukan referensi media yang menunjuk ke berkas hilang.
  await exec('DELETE FROM media WHERE id = ?', [id]);
  await deleteUpload(row.filename);
  await audit(user.id, 'media_delete', 'media', String(id));
  revalidatePath('/admin/media');
  redirect('/admin/media?deleted=1');
}

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = fields(formData);
  const parsed = settingsSchema.safeParse({
    site_title: raw.site_title ?? '',
    site_description: raw.site_description ?? '',
    vision: raw.vision ?? '',
    mission: raw.mission ?? '',
    contact_email: raw.contact_email ?? '',
    contact_phone: raw.contact_phone ?? '',
    contact_address: raw.contact_address ?? '',
    social_instagram: raw.social_instagram ?? '',
    social_facebook: raw.social_facebook ?? '',
    social_youtube: raw.social_youtube ?? '',
    home_gallery: raw.home_gallery ?? '',
    home_slideshow: raw.home_slideshow ?? '',
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' };
  const s = parsed.data;

  const images = (t: string) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const imageReferences = [...images(s.home_gallery), ...images(s.home_slideshow)];
  if (!(await validateMediaReferences(imageReferences))) return { error: 'Referensi gambar tidak ditemukan atau tidak valid.' };

  const previous = await getSettingsRaw();
  const normalized = {
    ...s,
    home_gallery: images(s.home_gallery).join('\n'),
    home_slideshow: images(s.home_slideshow).join('\n'),
  };
  const changedFields = (Object.keys(normalized) as Array<keyof typeof normalized>).filter(
    (key) => String(previous[key] ?? '') !== String(normalized[key] ?? ''),
  );

  await exec(
    `UPDATE settings SET site_title=?, site_description=?, vision=?, mission=?, contact_email=?, contact_phone=?,
       contact_address=?, social_instagram=?, social_facebook=?, social_youtube=?, home_gallery=?, home_slideshow=?
     WHERE id = 1`,
    [
      s.site_title, s.site_description, s.vision, s.mission, s.contact_email, s.contact_phone,
      s.contact_address, s.social_instagram, s.social_facebook, s.social_youtube,
      normalized.home_gallery, normalized.home_slideshow,
    ],
  );
  await syncMediaUsages('settings', 1, [normalized.home_gallery, normalized.home_slideshow]);
  await audit(user.id, 'settings_update', 'settings', '1', JSON.stringify({ changed_fields: changedFields }));
  revalidatePath('/', 'layout');
  revalidateTag('site-settings');
  return { ok: 'Pengaturan disimpan.' };
}

export async function currentSettingsForForm() {
  await requireUser();
  return getSettingsRaw();
}
