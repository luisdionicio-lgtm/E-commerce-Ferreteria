import { readFile, readdir } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { connect } from '@tidbcloud/serverless';

// Aplica exactamente los SQL versionados y sus checksums usando HTTPS.
// No modifica una migración ya aplicada ni continúa una aplicación incompleta.
const url = new URL(process.env.DATABASE_URL || '');
const database = decodeURIComponent(url.pathname.slice(1));
if (
  !url.hostname.endsWith('.tidbcloud.com') ||
  !/^ferremax(?:_course_verify_[a-z0-9_]+)?$/.test(database)
)
  throw new Error('Solo se admiten las bases ferremax dedicadas en TiDB Cloud');
if (process.env.CLOUD_MIGRATION_CONFIRM !== database)
  throw new Error('Confirma la base exacta mediante CLOUD_MIGRATION_CONFIRM');
const db = connect({ url: url.toString() });
await db.execute(`CREATE TABLE IF NOT EXISTS _prisma_migrations (
 id VARCHAR(36) NOT NULL PRIMARY KEY,
 checksum VARCHAR(64) NOT NULL,
 finished_at DATETIME(3),
 migration_name VARCHAR(255) NOT NULL,
 logs TEXT,
 rolled_back_at DATETIME(3),
 started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 applied_steps_count INTEGER UNSIGNED NOT NULL DEFAULT 0
)`);
const history = await db.execute(
  'SELECT migration_name, checksum, finished_at, rolled_back_at FROM _prisma_migrations',
);
if (history.some((row) => !row.finished_at && !row.rolled_back_at))
  throw new Error('Hay una migración incompleta. Revisa el esquema antes de continuar.');
const directory = new URL('../backend/prisma/migrations/', import.meta.url);
for (const name of (await readdir(directory, { withFileTypes: true }))
  .filter((item) => item.isDirectory())
  .map((item) => item.name)
  .sort()) {
  const sql = await readFile(new URL(name + '/migration.sql', directory), 'utf8');
  const checksum = createHash('sha256').update(sql).digest('hex');
  const existing = history.find((row) => row.migration_name === name && row.finished_at);
  if (existing) {
    if (existing.checksum !== checksum) throw new Error('Checksum distinto para ' + name);
    console.log(name + ': ya aplicada');
    continue;
  }
  // Los SQL de este repositorio no contienen delimitadores de rutinas ni ; en literales.
  const statements = sql
    .replace(/^\s*--.*$/gm, '')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
  const id = randomUUID();
  await db.execute(
    'INSERT INTO _prisma_migrations (id, checksum, migration_name) VALUES (?, ?, ?)',
    [id, checksum, name],
  );
  try {
    for (const statement of statements) await db.execute(statement);
    await db.execute(
      'UPDATE _prisma_migrations SET finished_at = CURRENT_TIMESTAMP(3), applied_steps_count = 1 WHERE id = ?',
      [id],
    );
    console.log(name + ': aplicada por HTTPS');
  } catch (error) {
    await db.execute('UPDATE _prisma_migrations SET logs = ? WHERE id = ?', [
      String(error.message).slice(0, 2000),
      id,
    ]);
    throw new Error('Migración incompleta: ' + name + '. Revisa el registro antes de reintentar.');
  }
}
