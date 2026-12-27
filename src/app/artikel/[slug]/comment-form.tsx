'use client';

import { useActionState } from 'react';
import { submitArticleCommentAction, type CommentFormState } from './comment-actions';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink';

export function ArticleCommentForm({ slug }: { slug: string }) {
  const action = submitArticleCommentAction.bind(null, slug);
  const [state, formAction, pending] = useActionState<CommentFormState, FormData>(action, undefined);

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-line/80 bg-white p-4 sm:p-5">
      <div>
        <label htmlFor="comment-author" className="text-sm font-semibold text-ink">Nama</label>
        <input id="comment-author" name="author_name" required minLength={2} maxLength={100} autoComplete="name" className={fieldClass} />
      </div>
      <div>
        <label htmlFor="comment-content" className="text-sm font-semibold text-ink">Komentar</label>
        <textarea id="comment-content" name="content" required minLength={5} maxLength={2000} rows={5} className={fieldClass} />
      </div>
      <p className="text-xs leading-5 text-muted">Komentar ditampilkan setelah ditinjau panitia. Jangan sertakan data pribadi.</p>
      <button type="submit" disabled={pending} className="btn-primary min-h-11 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? 'Mengirim…' : 'Kirim komentar'}
      </button>
      {state?.error && <p role="alert" className="text-sm text-red-800">{state.error}</p>}
      {state?.ok && <p role="status" aria-live="polite" className="text-sm text-primary-dark">{state.ok}</p>}
    </form>
  );
}
