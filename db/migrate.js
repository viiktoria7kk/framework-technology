import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const SCHEMA_PATH = path.join(process.cwd(), 'db', 'schema.sql');
const MIGRATION_NAME = 'schema';

async function getSchemaHash() {
  const sql = await fs.readFile(SCHEMA_PATH, 'utf8');
  return crypto.createHash('md5').update(sql).digest('hex');
}

export async function runMigration(fastify) {
  const { db, log } = fastify;

  const sql = await fs.readFile(SCHEMA_PATH, 'utf8');
  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    await db.query(stmt);
  }

  const currentHash = await getSchemaHash();

  const [rows] = await db.query('SELECT hash FROM migrations WHERE name = ?', [MIGRATION_NAME]);

  if (rows.length === 0) {
    await db.query('INSERT INTO migrations (name, hash) VALUES (?, ?)', [
      MIGRATION_NAME,
      currentHash,
    ]);
    log.info('Migration record created.');
    return;
  }

  if (rows[0].hash !== currentHash) {
    log.warn(
      'Database schema has changed since last run. Review and apply migrations manually if needed.'
    );
    await db.query('UPDATE migrations SET hash = ? WHERE name = ?', [currentHash, MIGRATION_NAME]);
  }
}
