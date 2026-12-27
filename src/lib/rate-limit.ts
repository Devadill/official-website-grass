import { exec, one } from './db';

export async function hitRateLimit(key: string, limit: number, windowSec: number, cost = 1): Promise<boolean> {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowSec) || windowSec < 1
    || !Number.isSafeInteger(cost) || cost < 1) {
    throw new Error('Parameter rate limit tidak valid.');
  }
  await exec(
    `INSERT INTO rate_limits (k, hits, reset_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))
     ON DUPLICATE KEY UPDATE
       hits = IF(reset_at < NOW(), ?, hits + ?),
       reset_at = IF(reset_at < NOW(), DATE_ADD(NOW(), INTERVAL ? SECOND), reset_at)`,
    [key, cost, windowSec, cost, cost, windowSec],
  );
  const row = await one<{ hits: number }>('SELECT hits FROM rate_limits WHERE k = ?', [key]);
  return (row?.hits ?? 0) <= limit;
}
