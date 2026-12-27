'use client';

import { useActionState } from 'react';
import type { FormState } from '../actions';
import { Alert } from '@/components/alert';
import { Icon } from '@/components/icons';
import { createBackupAction } from '../backup-actions';

export function BackupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createBackupAction, undefined);
  return (
    <form action={action} className="space-y-3">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <button type="submit" disabled={pending} className="btn-primary disabled:cursor-wait disabled:opacity-60">
        <Icon name="database" className="h-4 w-4" />
        {pending ? 'Membuat backup…' : 'Buat backup sekarang'}
      </button>
      <p className="text-[11px] leading-5 text-muted">
        Dump SQL tabel konten disimpan di direktori backup yang dikonfigurasi (<code className="rounded bg-surface px-1 font-mono">BACKUP_DIR</code>). Tabel sesi dan rate limit tidak disertakan.
      </p>
    </form>
  );
}
