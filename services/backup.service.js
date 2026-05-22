import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';

function getTimestamp() {
  return new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
}

function isBackupArchiveName(name) {
  return /^\d{4}-\d{2}-\d{2}T.*\.gz$/.test(name);
}

function isValidBackupTimestamp(timestamp) {
  return /^\d{4}-\d{2}-\d{2}T[\d-]+Z$/.test(String(timestamp));
}

async function trimBackups(backupsDir, keepLast) {
  const entries = await fsPromises.readdir(backupsDir, { withFileTypes: true });

  const archives = entries
    .filter((entry) => entry.isFile() && isBackupArchiveName(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => b.localeCompare(a));

  const outdated = archives.slice(keepLast);
  await Promise.all(
    outdated.map((archiveName) =>
      fsPromises.rm(path.join(backupsDir, archiveName), { force: true })
    )
  );
}

async function createStartupBackup({
  items = [],
  backupsDir = path.join(process.cwd(), 'data', 'backups'),
  keepLast = 5,
  log = console,
} = {}) {
  if (!items.length) {
    log.info?.('Startup backup skipped (no items in database).');
    return null;
  }

  await fsPromises.mkdir(backupsDir, { recursive: true });

  const timestamp = getTimestamp();
  const backupFileName = `${timestamp}.gz`;
  const backupPath = path.join(backupsDir, backupFileName);

  const ndjson = items.map((item) => JSON.stringify(item)).join('\n');
  const sourceStream = Readable.from([ndjson]);
  const gzipStream = zlib.createGzip();
  const destinationStream = fs.createWriteStream(backupPath);

  await pipeline(sourceStream, gzipStream, destinationStream);
  await trimBackups(backupsDir, keepLast);

  return {
    timestamp,
    backupPath,
    backupFileName,
    processedFiles: items.length,
  };
}

function getBackupArchivePath({
  timestamp,
  backupsDir = path.join(process.cwd(), 'data', 'backups'),
} = {}) {
  if (!isValidBackupTimestamp(timestamp)) return null;
  return path.join(backupsDir, `${timestamp}.gz`);
}

export default {
  createStartupBackup,
  getBackupArchivePath,
  isValidBackupTimestamp,
};
