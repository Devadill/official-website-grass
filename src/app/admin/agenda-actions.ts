'use server';

import { revalidatePath } from 'next/cache';
import { audit } from '@/lib/audit';
import { exec, one } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { activitySchema, parseLocalDateTime } from '@/lib/validation';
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

function revalidateAgenda(): void {
  revalidatePath('/kegiatan');
  revalidatePath('/admin/agenda');
  revalidatePath('/admin');
}

export async function saveActivityAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formId(formData);
  if (Number.isNaN(id)) return { error: 'ID agenda tidak valid.' };

  const parsed = activitySchema.safeParse({
    title: formString(formData, 'title'),
    summary: formString(formData, 'summary'),
    location: formString(formData, 'location'),
    starts_at: formString(formData, 'starts_at'),
    ends_at: formString(formData, 'ends_at'),
    published: formString(formData, 'published') === '1' ? '1' : '0',
    gallery_id: formString(formData, 'gallery_id'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' };

  const a = parsed.data;
  const startsAt = parseLocalDateTime(a.starts_at);
  if (!startsAt) return { error: 'Waktu mulai tidak valid.' };
  const endsAt = a.ends_at ? parseLocalDateTime(a.ends_at) : null;
  if (a.ends_at && !endsAt) return { error: 'Waktu selesai tidak valid.' };
  const published = a.published === '1' ? 1 : 0;
  const galleryId = a.gallery_id ? Number(a.gallery_id) : null;
  if (galleryId !== null && (!Number.isSafeInteger(galleryId) || galleryId < 1)) return { error: 'Album kegiatan tidak valid.' };
  if (galleryId !== null && !(await one<{ id: number }>('SELECT id FROM galleries WHERE id = ?', [galleryId]))) return { error: 'Album kegiatan tidak ditemukan.' };

  if (id) {
    const result = await exec(
      'UPDATE activities SET title = ?, summary = ?, location = ?, starts_at = ?, ends_at = ?, published = ?, gallery_id = ? WHERE id = ?',
      [a.title, a.summary, a.location, startsAt, endsAt, published, galleryId, id],
    );
    if (result.affectedRows === 0) {
      const existing = await one<{ id: number }>('SELECT id FROM activities WHERE id = ?', [id]);
      if (!existing) return { error: 'Agenda tidak ditemukan.' };
    }
    await audit(user.id, 'activity_update', 'activity', String(id));
  } else {
    const result = await exec(
      'INSERT INTO activities (title, summary, location, starts_at, ends_at, published, gallery_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [a.title, a.summary, a.location, startsAt, endsAt, published, galleryId],
    );
    await audit(user.id, 'activity_create', 'activity', String(result.insertId));
  }

  revalidateAgenda();
  return { ok: 'Agenda disimpan.' };
}

export async function deleteActivityAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return;
  const result = await exec('DELETE FROM activities WHERE id = ?', [id]);
  if (result.affectedRows > 0) {
    await audit(user.id, 'activity_delete', 'activity', String(id));
    revalidateAgenda();
  }
}

export async function toggleActivityPublishedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return;
  const result = await exec('UPDATE activities SET published = 1 - published WHERE id = ?', [id]);
  if (result.affectedRows > 0) {
    await audit(user.id, 'activity_publish_toggle', 'activity', String(id));
    revalidateAgenda();
  }
}
