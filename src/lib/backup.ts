import { mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pool } from './db';

export const BACKUP_DIR = process.env.BACKUP_DIR?.trim() || path.join(process.cwd(), 'storage', 'backups');
const BACKUP_NAME = /^backup-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.sql$/;
const BACKUP_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_BACKUPS = 20;

/** Tabel yang di-dump. Tabel sesi dan rate limit sengaja dilewati. */
const TABLES = [
  'users',
  'articles',
  'media_usages',
  'article_revisions',
  'media',
  'settings',
  'members',
  'attendance_sessions',
  'attendance_records',
  'inventory_items',
  'inventory_batches',
  'inventory_movements',
  'org_positions',
  'galleries',
  'activities',
  'article_comments',
  'audit_logs',
] as const;

export type BackupFile = { filename: string; size: number; createdAt: Date };

export function isBackupFilename(value: string): boolean {
  return BACKUP_NAME.test(value);
}

/** Format DATETIME MySQL dalam WIB (UTC+7) agar hasil restore tidak bergeser. */
function sqlDateTime(value: Date): string {
  const shifted = new Date(value.getTime() + 7 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 19).replace('T', ' ');
}

function sqlValue(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return `'${sqlDateTime(value)}'`;
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  return `'${String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\0/g, '\\0')}'`;
}

/**
 * Menyusun satu tabel menjadi SQL yang dapat dipulihkan ke database hasil migrasi.
 * `DELETE` lebih dulu agar baris bawaan `schema.sql` (mis. settings id=1) tidak bentrok.
 */
export function renderTableDump(table: string, records: Array<Record<string, unknown>>): string {
  const header = `-- Tabel ${table} (${records.length} baris)\nDELETE FROM \`${table}\`;\n`;
  if (!records.length) return `${header}\n`;
  const columns = Object.keys(records[0]);
  const columnList = columns.map((column) => `\`${column}\``).join(', ');
  const values = records
    .map((record) => `(${columns.map((column) => sqlValue(record[column])).join(', ')})`)
    .join(',\n');
  return `${header}INSERT INTO \`${table}\` (${columnList}) VALUES\n${values};\n\n`;
}

async function dumpTable(table: string): Promise<string> {
  const [rows] = await pool.query(`SELECT * FROM \`${table}\``);
  return renderTableDump(table, rows as Array<Record<string, unknown>>);
}

/** Menulis dump SQL seluruh tabel konten ke direktori backup dan mengembalikan nama berkas. */
export async function writeBackup(): Promise<string> {
  try {
    await mkdir(BACKUP_DIR, { recursive: true });
  } catch (error) {
    throw new Error(`Direktori backup tidak dapat dibuat atau ditulis: ${BACKUP_DIR}`, { cause: error });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-${stamp}.sql`;
  const parts = [
    `-- Backup database PMR Wira\n-- Dibuat: ${new Date().toISOString()}\n-- Catatan: tabel sessions dan rate_limits tidak disertakan.\n\n`,
    'SET FOREIGN_KEY_CHECKS = 0;\n\n',
  ];
  for (const table of TABLES) parts.push(await dumpTable(table));
  parts.push('SET FOREIGN_KEY_CHECKS = 1;\n');
  try {
    await writeFile(path.join(BACKUP_DIR, filename), parts.join(''), { flag: 'wx' });
  } catch (error) {
    throw new Error(`File backup tidak dapat ditulis ke ${BACKUP_DIR}`, { cause: error });
  }
  await pruneBackupFiles();
  return filename;
}

export async function pruneBackupFiles(directory = BACKUP_DIR, now = new Date()): Promise<string[]> {
  const names = await readdir(directory);
  const files = await Promise.all(
    names.filter((name) => BACKUP_NAME.test(name)).map(async (filename) => ({
      filename,
      modifiedAt: (await stat(path.join(directory, filename))).mtime,
    })),
  );
  files.sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());
  const removed: string[] = [];
  for (const [index, file] of files.entries()) {
    if (now.getTime() - file.modifiedAt.getTime() > BACKUP_RETENTION_MS || index >= MAX_BACKUPS) {
      await unlink(path.join(directory, file.filename));
      removed.push(file.filename);
    }
  }
  return removed;
}

export async function listBackupFiles(): Promise<BackupFile[]> {
  try {
    const names = await readdir(BACKUP_DIR);
    const files = await Promise.all(
      names.filter((name) => BACKUP_NAME.test(name)).map(async (filename) => {
        const info = await stat(path.join(BACKUP_DIR, filename));
        return { filename, size: info.size, createdAt: info.mtime };
      }),
    );
    return files.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 20);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}
