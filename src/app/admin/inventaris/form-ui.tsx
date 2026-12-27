'use client';

import type { ReactNode } from 'react';
import type { FormState } from '../actions';
import { Notice } from '../ui';

export const inputClass = 'mt-2 min-h-11 w-full rounded-xl border border-line px-3 py-2 text-sm';

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return <div className="min-w-0"><label htmlFor={id} className="block text-sm font-semibold text-ink">{label}</label>{children}</div>;
}

export function FormFeedback({ state }: { state: FormState }) {
  return <>{state?.error && <Notice kind="danger">{state.error}</Notice>}{state?.ok && <Notice>{state.ok}</Notice>}</>;
}
