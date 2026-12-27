'use server';

import { z } from 'zod';
import { exec } from '@/lib/db';
import { getPublishedArticle } from '@/lib/data';
import { hitRateLimit } from '@/lib/rate-limit';
import { clientIp, hashIp } from '@/lib/request';

export type CommentFormState = { error?: string; ok?: string } | undefined;

const commentSchema = z.object({
  author_name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(100, 'Nama maksimal 100 karakter.'),
  content: z.string().trim().min(5, 'Komentar minimal 5 karakter.').max(2000, 'Komentar maksimal 2.000 karakter.'),
});

export async function submitArticleCommentAction(slug: string, _previous: CommentFormState, formData: FormData): Promise<CommentFormState> {
  const article = await getPublishedArticle(slug);
  if (!article) return { error: 'Artikel tidak tersedia untuk dikomentari.' };

  const parsed = commentSchema.safeParse({
    author_name: formData.get('author_name'),
    content: formData.get('content'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Komentar tidak valid.' };

  const ip = await clientIp();
  const ipHash = ip === 'unknown' ? null : hashIp(ip);
  const rateKey = ipHash ?? 'unknown';
  if (!await hitRateLimit(`article-comment:${article.id}:${rateKey}`, 3, 10 * 60)) {
    return { error: 'Batas kirim komentar tercapai. Coba lagi beberapa saat.' };
  }

  await exec(
    `INSERT INTO article_comments (article_id, author_name, content, ip_hash, status)
     VALUES (?, ?, ?, ?, 'pending')`,
    [article.id, parsed.data.author_name, parsed.data.content, ipHash],
  );
  return { ok: 'Komentar diterima dan akan tampil setelah ditinjau panitia.' };
}
