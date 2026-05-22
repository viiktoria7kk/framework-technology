import fs from 'node:fs/promises';
import path from 'node:path';

function getTimestamp() {
  // Safe for Windows folder names
  return new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
}

function isBackupDirName(name) {
  return /^\d{4}-\d{2}-\d{2}T/.test(name);
}

async function copyItems(itemsDir, backupDir) {
  let entries;

  try {
    entries = await fs.readdir(itemsDir, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return 0;
    throw error;
  }

  const files = entries
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((name) => name.endsWith('.json'))
    .filter((name) => !name.endsWith('.tmp.json') && !name.endsWith('.bak.json'));

  await fs.mkdir(backupDir, { recursive: true });
  await Promise.all(
    files.map((name) => fs.copyFile(path.join(itemsDir, name), path.join(backupDir, name)))
  );

  return files.length;
}

async function trimBackups(backupsRootDir, keepLast) {
  let entries;

  try {
    entries = await fs.readdir(backupsRootDir, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }

  const backupDirs = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter(isBackupDirName)
    .sort((a, b) => b.localeCompare(a)); // newest first

  const toDelete = backupDirs.slice(keepLast);
  await Promise.all(
    toDelete.map((name) => fs.rm(path.join(backupsRootDir, name), { recursive: true, force: true }))
  );
}

/**
 * Backup items on server startup.
 *
 * Exceptional situations handled:
 * - `data/items/` missing -> backup is skipped (0 files copied)
 * - `data/backups/` missing -> auto-created
 * - more than `keepLast` backups -> older backups are deleted
 * - tmp/bak files are ignored (`*.tmp.json`, `*.bak.json`)
 */
export default async function backupItemsOnStartup({
  itemsDir = path.join(process.cwd(), 'data', 'items'),
  backupsRootDir = path.join(process.cwd(), 'data', 'backups'),
  keepLast = 5,
  log = console,
} = {}) {
  const timestamp = getTimestamp();
  const backupDir = path.join(backupsRootDir, timestamp);
  const backupRelativeDir = path.join('data', 'backups', timestamp);

  try {
    const copied = await copyItems(itemsDir, backupDir);
    await trimBackups(backupsRootDir, keepLast);

    if (copied === 0) {
      log.info?.('Startup backup skipped (no items directory or no items).');
      return;
    }

    log.info?.({ backupDir: backupRelativeDir, copied }, 'Startup backup completed.');
  } catch (error) {
    log.warn?.({ err: error }, 'Startup backup failed.');
  }
}
