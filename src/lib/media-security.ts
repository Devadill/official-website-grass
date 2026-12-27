import { lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import { one } from './db';
import { uploadDir } from './uploads';

const MEDIA_REFERENCE = /^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/;

/** Validates the canonical media URL, DB record, and regular file within the upload directory. */
export async function isValidMediaReference(value: string): Promise<boolean> {
  if (!MEDIA_REFERENCE.test(value)) return false;

  const filename = value.slice('/media/'.length);
  const row = await one<{ id: number }>('SELECT id FROM media WHERE filename = ?', [filename]);
  if (!row) return false;

  try {
    const root = await realpath(uploadDir());
    const target = path.resolve(root, filename);
    const relative = path.relative(root, target);
    if (!relative || relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) return false;

    const info = await lstat(target);
    if (!info.isFile() || info.isSymbolicLink()) return false;
    const actual = await realpath(target);
    const actualRelative = path.relative(root, actual);
    return actualRelative !== '..' && !actualRelative.startsWith(`..${path.sep}`) && !path.isAbsolute(actualRelative);
  } catch {
    return false;
  }
}

export async function validateMediaReferences(values: string[]): Promise<boolean> {
  for (const value of values) {
    if (value !== '' && !(await isValidMediaReference(value))) return false;
  }
  return true;
}
