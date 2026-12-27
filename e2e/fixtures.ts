import type { Connection, RowDataPacket } from 'mysql2/promise';

export const E2E_MEMBER_NAME = 'E2E Playwright Member';
export const E2E_GALLERY_SLUG = 'e2e-playwright-gallery';

export async function cleanE2EFixtures(connection: Connection) {
  const [sessions] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM attendance_sessions WHERE title LIKE ?',
    ['E2E Playwright Session %'],
  );
  for (const session of sessions) {
    await connection.execute('DELETE FROM attendance_records WHERE session_id = ?', [session.id]);
  }
  await connection.execute('DELETE FROM attendance_sessions WHERE title LIKE ?', ['E2E Playwright Session %']);
  await connection.execute('DELETE FROM attendance_records WHERE member_id IN (SELECT id FROM members WHERE name = ?)', [E2E_MEMBER_NAME]);
  await connection.execute('DELETE FROM members WHERE name = ? AND class_name = ?', [E2E_MEMBER_NAME, 'E2E']);

  const [articles] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM articles WHERE slug LIKE ?',
    ['e2e-playwright-%'],
  );
  for (const article of articles) {
    await connection.execute('DELETE FROM media_usages WHERE entity_type = ? AND entity_id = ?', ['article', String(article.id)]);
    await connection.execute('DELETE FROM article_comments WHERE article_id = ?', [article.id]);
    await connection.execute('DELETE FROM article_revisions WHERE article_id = ?', [article.id]);
  }
  await connection.execute('DELETE FROM articles WHERE slug LIKE ?', ['e2e-playwright-%']);
  await connection.execute('DELETE FROM galleries WHERE slug = ?', [E2E_GALLERY_SLUG]);
  await connection.execute('DELETE FROM page_views WHERE path = ?', [`/kegiatan/${E2E_GALLERY_SLUG}`]);

  const [media] = await connection.execute<RowDataPacket[]>(
    'SELECT filename FROM media WHERE original_name = ?',
    ['e2e-playwright.png'],
  );
  for (const item of media) {
    await connection.execute('DELETE FROM media_usages WHERE media_filename = ?', [item.filename]);
    await connection.execute('DELETE FROM media WHERE filename = ?', [item.filename]);
  }
}
