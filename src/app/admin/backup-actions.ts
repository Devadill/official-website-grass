'use server';

import { revalidatePath } from 'next/cache';
import { audit } from '@/lib/audit';
import { listBackupFiles, writeBackup, type BackupFile } from '@/lib/backup';
import { requireSuperadmin } from '@/lib/session';
import { hitRateLimit } from '@/lib/rate-limit';
import type { FormState } from './actions';

export async function createBackupAction(_prev: FormState): Promise<FormState> {
  const user = await requireSuperadmin();
  if (!await hitRateLimit(`backup-create:${user.id}`, 2, 60 * 60)) {
    return { error: 'Batas pembuatan backup tercapai. Coba lagi setelah satu jam.' };
  }
  try {
    const filename = await writeBackup();
    await audit(user.id, 'backup_create', 'backup', filename);
    revalidatePath('/admin/backup');
    return { ok: `Backup dibuat: ${filename}` };
  } catch {
    return { error: 'Gagal membuat backup database.' };
  }
}

export async function loadBackups(): Promise<BackupFile[]> {
  await requireSuperadmin();
  return listBackupFiles();
}
