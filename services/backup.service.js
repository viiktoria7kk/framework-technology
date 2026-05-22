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

async function getItemFiles(itemsDir) {
  try {
    const entries = await fsPromises.readdir(itemsDir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .filter((entry) => !entry.name.endsWith('.tmp.json') && !entry.name.endsWith('.bak.json'))
      .map((entry) => entry.name)
      .sort((a, b) => {
        const idA = Number(path.basename(a, '.json'));
        const idB = Number(path.basename(b, '.json'));
        if (Number.isInteger(idA) && Number.isInteger(idB)) return idA - idB;
        return a.localeCompare(b);
      })
      .map((name) => path.join(itemsDir, name));
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

async function* combineFiles(files, log = console) {
  for (const filePath of files) {
    try {
      const readStream = fs.createReadStream(filePath);
      for await (const chunk of readStream) {
        yield chunk;
      }
      yield '\n';
    } catch (error) {
      log.warn?.({ err: error, filePath }, 'Startup backup skipped unreadable item file.');
    }
  }
}

async function trimBackups(backupsDir, keepLast) {
  const entries = await fsPromises.readdir(backupsDir, { withFileTypes: true });

  const archives = entries
    .filter((entry) => entry.isFile() && isBackupArchiveName(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => b.localeCompare(a));

  const outdated = archives.slice(keepLast);
  await Promise.all(
    outdated.map((archiveName) => fsPromises.rm(path.join(backupsDir, archiveName), { force: true }))
  );
}

async function createStartupBackup({
  itemsDir = path.join(process.cwd(), 'data', 'items'),
  backupsDir = path.join(process.cwd(), 'data', 'backups'),
  keepLast = 5,
  log = console,
} = {}) {
  await fsPromises.mkdir(backupsDir, { recursive: true });

  const files = await getItemFiles(itemsDir);
  if (files.length === 0) {
    log.info?.('Startup backup skipped (no items directory or no items).');
    return null;
  }

  const timestamp = getTimestamp();
  const backupFileName = `${timestamp}.gz`;
  const backupPath = path.join(backupsDir, backupFileName);

  const sourceStream = Readable.from(combineFiles(files, log));
  const gzipStream = zlib.createGzip();
  const destinationStream = fs.createWriteStream(backupPath);

  await pipeline(sourceStream, gzipStream, destinationStream);
  await trimBackups(backupsDir, keepLast);

  return {
    timestamp,
    backupPath,
    backupFileName,
    processedFiles: files.length,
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
