'use server';

import { revalidatePath } from 'next/cache';
import { audit } from '@/lib/audit';
import { exec, one } from '@/lib/db';
import { validateMediaReferences } from '@/lib/media-security';
import { syncMediaUsages } from '@/lib/media-usages';
import { requireUser } from '@/lib/session';
import { gallerySchema } from '@/lib/validation';
import type { FormState } from './actions';

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function formId(formData: FormData): number | null {
  const value = formString(formData, 'id');
  if (!value) return null;
  if (!/^\d+$/.test(value)) return Number.NaN;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : Number.NaN;
}

function photoLines(value: string): string[] {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function revalidateGalleries(): void {
  revalidatePath('/kegiatan');
  revalidatePath('/admin/galeri');
  revalidatePath('/admin');
}

export async function saveGalleryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formId(formData);
  if (Number.isNaN(id)) return { error: 'ID album tidak valid.' };

  const parsed = gallerySchema.safeParse({
    title: formString(formData, 'title'),
    slug: formString(formData, 'slug'),
    cover: formString(formData, 'cover'),
    photos: formString(formData, 'photos'),
    event_date: formString(formData, 'event_date'),
    published: formString(formData, 'published') === '1' ? '1' : '0',
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' };

  const g = parsed.data;
  const photos = photoLines(g.photos);
  if (!(await validateMediaReferences([g.cover, ...photos]))) {
    return { error: 'Sampul atau foto album tidak ditemukan atau tidak valid.' };
  }

  const clash = await one<{ id: number }>('SELECT id FROM galleries WHERE slug = ? AND id <> ?', [g.slug, id ?? 0]);
  if (clash) return { error: 'Slug sudah dipakai album lain.' };

  const published = g.published === '1' ? 1 : 0;
  const cover = g.cover || photos[0] || null;
  const photosJson = JSON.stringify(photos);

  if (id) {
    const linked = await one<{ c: number }>('SELECT COUNT(*) AS c FROM activities WHERE gallery_id = ?', [id]);
    if ((linked?.c ?? 0) > 0) revalidatePath('/kegiatan');
  }

  if (id) {
    const result = await exec(
      'UPDATE galleries SET title = ?, slug = ?, cover = ?, photos = ?, event_date = ?, published = ? WHERE id = ?',
      [g.title, g.slug, cover, photosJson, g.event_date || null, published, id],
    );
    if (result.affectedRows === 0) {
      const existing = await one<{ id: number }>('SELECT id FROM galleries WHERE id = ?', [id]);
      if (!existing) return { error: 'Album tidak ditemukan.' };
    }
    await syncMediaUsages('gallery', id, [cover, photosJson]);
    await audit(user.id, 'gallery_update', 'gallery', String(id));
  } else {
    const result = await exec(
      'INSERT INTO galleries (title, slug, cover, photos, event_date, published) VALUES (?, ?, ?, ?, ?, ?)',
      [g.title, g.slug, cover, photosJson, g.event_date || null, published],
    );
    await syncMediaUsages('gallery', result.insertId, [cover, photosJson]);
    await audit(user.id, 'gallery_create', 'gallery', String(result.insertId));
  }

  revalidateGalleries();
  return { ok: 'Album disimpan.' };
}

export async function deleteGalleryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return;
  const result = await exec('DELETE FROM galleries WHERE id = ?', [id]);
  if (result.affectedRows > 0) {
    await syncMediaUsages('gallery', id, []);
    await exec('UPDATE activities SET gallery_id = NULL WHERE gallery_id = ?', [id]);
    await audit(user.id, 'gallery_delete', 'gallery', String(id));
    revalidateGalleries();
  }
}

export async function toggleGalleryPublishedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return;
  const result = await exec('UPDATE galleries SET published = 1 - published WHERE id = ?', [id]);
  if (result.affectedRows > 0) {
    // Tautan agenda sengaja dipertahankan: query publik sudah menyaring album
    // yang belum terbit, sehingga menerbitkan ulang album tidak kehilangan relasi.
    await audit(user.id, 'gallery_publish_toggle', 'gallery', String(id));
    revalidateGalleries();
  }
}
