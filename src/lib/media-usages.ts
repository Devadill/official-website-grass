import type { RowDataPacket } from 'mysql2/promise';
import { pool } from './db';

const MEDIA_PATH = /\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp)/g;
type FilenameRow = RowDataPacket & { filename: string };

export type MediaEntityType = 'article' | 'gallery' | 'settings' | 'org_position';

export function extractMediaFilenames(values: Array<string | null | undefined>): string[] {
  const filenames = new Set<string>();
  for (const value of values) {
    if (!value) continue;
    for (const match of value.matchAll(MEDIA_PATH)) filenames.add(match[1]);
  }
  return [...filenames];
}

export async function syncMediaUsages(entityType: MediaEntityType, entityId: number, values: Array<string | null | undefined>): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM media_usages WHERE entity_type = ? AND entity_id = ?', [entityType, entityId]);

    const filenames = extractMediaFilenames(values);
    if (filenames.length) {
      const placeholders = filenames.map(() => '?').join(', ');
      const [rows] = await connection.execute<FilenameRow[]>(
        `SELECT filename FROM media WHERE filename IN (${placeholders})`,
        filenames,
      );
      const existing = rows.map((row) => row.filename);
      if (existing.length) {
        const valuesSql = existing.map(() => '(?, ?, ?)').join(', ');
        const params = existing.flatMap((filename) => [filename, entityType, entityId]);
        await connection.execute(
          `INSERT INTO media_usages (media_filename, entity_type, entity_id) VALUES ${valuesSql}`,
          params,
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
