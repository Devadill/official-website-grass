'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { audit } from '@/lib/audit';
import { exec, one } from '@/lib/db';
import { requireUser } from '@/lib/session';

export async function moderateArticleCommentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = z.object({
    id: z.coerce.number().int().positive(),
    action: z.enum(['approve', 'delete']),
  }).safeParse({
    id: formData.get('id'),
    action: formData.get('action'),
  });
  if (!parsed.success) redirect('/admin/artikel/komentar?error=invalid');

  const comment = await one<{ article_slug: string | null }>(
    `SELECT a.slug AS article_slug FROM article_comments c
       LEFT JOIN articles a ON a.id = c.article_id
      WHERE c.id = ?`,
    [parsed.data.id],
  );
  if (!comment) redirect('/admin/artikel/komentar?error=missing');

  if (parsed.data.action === 'approve') {
    const result = await exec(
      "UPDATE article_comments SET status = 'approved' WHERE id = ? AND status = 'pending'",
      [parsed.data.id],
    );
    if (result.affectedRows) await audit(user.id, 'article_comment_approve', 'article_comment', String(parsed.data.id));
  } else {
    const result = await exec('DELETE FROM article_comments WHERE id = ? AND status = ?', [parsed.data.id, 'pending']);
    if (result.affectedRows) await audit(user.id, 'article_comment_delete', 'article_comment', String(parsed.data.id));
  }

  revalidatePath('/admin/artikel/komentar');
  if (comment.article_slug) revalidatePath(`/artikel/${comment.article_slug}`);
  redirect('/admin/artikel/komentar?notice=updated');
}
