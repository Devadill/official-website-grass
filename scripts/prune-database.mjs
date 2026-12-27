import mysql from 'mysql2/promise';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL belum diatur');
  process.exit(1);
}

const conn = await mysql.createConnection({ uri: url });
try {
  const [pageViews] = await conn.execute(
    'DELETE FROM page_views WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)',
  );
  const [auditLogs] = await conn.execute(
    'DELETE FROM audit_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 365 DAY)',
  );
  const [rateLimits] = await conn.execute('DELETE FROM rate_limits WHERE reset_at < NOW()');
  const [sessions] = await conn.execute('DELETE FROM sessions WHERE expires_at < NOW()');
  console.log(`Pembersihan selesai: page_views=${pageViews.affectedRows}, audit_logs=${auditLogs.affectedRows}, rate_limits=${rateLimits.affectedRows}, sessions=${sessions.affectedRows}.`);
} finally {
  await conn.end();
}
