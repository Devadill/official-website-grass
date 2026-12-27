import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { listPendingArticleComments } from '@/lib/data';
import { moderateArticleCommentAction } from '../../article-comment-actions';
import { EmptyState, PageHeader, Panel } from '../../ui';

export const metadata: Metadata = { title: 'Moderasi komentar', robots: { index: false, follow: false } };

export default async function ArticleCommentsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireUser();
  const [comments, params] = await Promise.all([listPendingArticleComments(), searchParams]);
  return (
    <>
      <PageHeader
        eyebrow="Pusat konten"
        title="Moderasi komentar"
        description="Komentar baru menunggu persetujuan sebelum ditampilkan pada artikel."
        actions={<Link href="/admin/artikel" className="btn-secondary min-h-10 px-4 py-2 text-sm">Kembali ke artikel</Link>}
      />
      {params.error === 'invalid' && <p role="alert" className="mt-4 text-sm text-red-800">Permintaan moderasi tidak valid.</p>}
      {params.error === 'missing' && <p role="alert" className="mt-4 text-sm text-red-800">Komentar sudah tidak tersedia.</p>}
      {params.notice === 'updated' && <p role="status" aria-live="polite" aria-atomic="true" className="mt-4 text-sm text-primary-dark">Perubahan komentar disimpan.</p>}

      <Panel className="mt-5" title={`Menunggu ditinjau · ${comments.length}`} description="Setujui komentar yang sesuai atau hapus komentar yang tidak layak.">
        {comments.length ? (
          <ul className="divide-y divide-line/70">
            {comments.map((comment) => (
              <li key={comment.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    <strong className="text-ink">{comment.author_name}</strong>
                    {' · '}
                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(comment.created_at))}
                    {' · '}
                    {comment.article_slug ? <Link href={`/artikel/${comment.article_slug}#komentar`} className="font-semibold text-primary-dark hover:underline">{comment.article_title}</Link> : 'Artikel telah dihapus'}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink">{comment.content}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <form action={moderateArticleCommentAction}>
                    <input type="hidden" name="id" value={comment.id} />
                    <input type="hidden" name="action" value="approve" />
                    <button className="btn-primary min-h-10 px-3 py-2 text-xs">Setujui</button>
                  </form>
                  <form action={moderateArticleCommentAction}>
                    <input type="hidden" name="id" value={comment.id} />
                    <input type="hidden" name="action" value="delete" />
                    <button className="btn-secondary min-h-10 px-3 py-2 text-xs">Hapus</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="article" title="Tidak ada komentar menunggu" description="Komentar baru akan muncul di sini untuk ditinjau." />
        )}
      </Panel>
    </>
  );
}
