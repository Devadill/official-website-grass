'use client';

import { useActionState, useEffect, useRef } from 'react';
import { changePasswordAction, loginAction, type FormState } from './actions';
import { Alert } from '@/components/alert';
import { Icon } from '@/components/icons';
import { Turnstile, type TurnstileHandle } from '@/components/turnstile';

const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted/60';
const label = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-muted/80';

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, undefined);
  const turnstile = useRef<TurnstileHandle>(null);
  const submitted = useRef(false);

  useEffect(() => {
    if (pending) {
      submitted.current = true;
    } else if (submitted.current) {
      submitted.current = false;
      turnstile.current?.reset();
    }
  }, [pending]);

  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <div>
        <label htmlFor="username" className={label}>Username</label>
        <input id="username" name="username" required autoComplete="username" maxLength={100} className={input} placeholder="Masukkan username" />
      </div>
      <div>
        <label htmlFor="password" className={label}>Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" maxLength={200} className={input} placeholder="••••••••••••" />
      </div>
      <Turnstile ref={turnstile} />
      <button type="submit" disabled={pending} className="btn-primary w-full disabled:cursor-wait disabled:opacity-60">
        <Icon name="login" className="h-4 w-4" />
        {pending ? 'Memproses…' : 'Masuk'}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert kind="success">{state.ok}</Alert>}
      <div>
        <label htmlFor="current" className={label}>Password saat ini</label>
        <input id="current" name="current" type="password" required autoComplete="current-password" className={input} />
      </div>
      <div>
        <label htmlFor="next" className={label}>Password baru (min. 12 karakter)</label>
        <input id="next" name="next" type="password" required minLength={12} autoComplete="new-password" className={input} />
      </div>
      <div>
        <label htmlFor="confirm" className={label}>Ulangi password baru</label>
        <input id="confirm" name="confirm" type="password" required minLength={12} autoComplete="new-password" className={input} />
      </div>
      <button type="submit" disabled={pending} className="btn-primary disabled:cursor-wait disabled:opacity-60">
        <Icon name="check" className="h-4 w-4" />
        {pending ? 'Menyimpan…' : 'Simpan password'}
      </button>
    </form>
  );
}
