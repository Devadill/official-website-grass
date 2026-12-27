import { describe, expect, it } from 'vitest';
import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pruneBackupFiles, renderTableDump } from '@/lib/backup';

describe('renderTableDump', () => {
  it('clears the table before inserting so a restore does not collide with seeded rows', () => {
    const sql = renderTableDump('settings', [{ id: 1, site_title: 'PMR' }]);
    expect(sql.indexOf('DELETE FROM `settings`;')).toBeGreaterThan(-1);
    expect(sql.indexOf('DELETE FROM `settings`;')).toBeLessThan(sql.indexOf('INSERT INTO `settings`'));
    expect(sql).toContain("(1, 'PMR')");
  });

  it('emits only the delete for an empty table', () => {
    const sql = renderTableDump('activities', []);
    expect(sql).toContain('DELETE FROM `activities`;');
    expect(sql).not.toContain('INSERT INTO');
  });

  it('escapes quotes and newlines in text values', () => {
    const sql = renderTableDump('articles', [{ title: "O'Reilly\nbaris" }]);
    expect(sql).toContain("'O\\'Reilly\\nbaris'");
  });

  it('can dump and restore attendance tables with their session and member references', () => {
    const sessions = renderTableDump('attendance_sessions', [{ id: 2, title: 'Latihan Sabtu' }]);
    const records = renderTableDump('attendance_records', [{ session_id: 2, member_id: 7, status: 'present' }]);
    expect(sessions).toContain('DELETE FROM `attendance_sessions`;');
    expect(records).toContain('DELETE FROM `attendance_records`;');
    expect(records).toContain("(2, 7, 'present')");
  });

  it('removes backups older than 14 days while keeping recent and unrelated files', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'pmr-backup-'));
    const now = new Date('2026-12-16T00:00:00.000Z');
    const oldName = 'backup-2026-11-01T00-00-00-000Z.sql';
    const recentName = 'backup-2026-12-10T00-00-00-000Z.sql';
    try {
      await writeFile(path.join(directory, oldName), 'old');
      await writeFile(path.join(directory, recentName), 'recent');
      await writeFile(path.join(directory, 'keep.txt'), 'unrelated');
      const oldTime = new Date('2026-11-01T00:00:00.000Z');
      await utimes(path.join(directory, oldName), oldTime, oldTime);
      expect(await pruneBackupFiles(directory, now)).toEqual([oldName]);
      expect((await readdir(directory)).sort()).toEqual([recentName, 'keep.txt'].sort());
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('keeps only the 20 newest recent backups', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'pmr-backup-'));
    const now = new Date('2026-12-16T12:00:00.000Z');
    const firstTime = new Date('2026-12-16T10:00:00.000Z');
    const names = Array.from({ length: 21 }, (_, index) => {
      const time = new Date(firstTime.getTime() + index * 60_000).toISOString().replace(/[:.]/g, '-');
      return `backup-${time}.sql`;
    });
    try {
      await Promise.all(names.map((name) => writeFile(path.join(directory, name), 'backup')));
      await Promise.all(names.map(async (name) => {
        const index = names.indexOf(name);
        const mtime = new Date(firstTime.getTime() + index * 60_000);
        await utimes(path.join(directory, name), mtime, mtime);
      }));
      expect(await pruneBackupFiles(directory, now)).toEqual([names[0]]);
      expect(await readdir(directory)).toHaveLength(20);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
