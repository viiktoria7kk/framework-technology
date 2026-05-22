import fs from 'node:fs/promises';
import path from 'node:path';

function getTmpPath(filePath) {
  const directory = path.dirname(filePath);
  const base = path.basename(filePath, '.json');

  return path.join(directory, `${base}.tmp.json`);
}

function getBackupPath(filePath) {
  const directory = path.dirname(filePath);
  const base = path.basename(filePath, '.json');

  return path.join(directory, `${base}.bak.json`);
}

/**
 * Atomic JSON write using "write to tmp, then rename".
 *
 * Considered exceptional situations:
 * - missing target directory (creates it with recursive mkdir)
 * - rename collisions on Windows when target file exists (uses a short-lived .bak)
 * - write/rename failures (cleans up tmp file where possible)
 */
export default async function atomicWriteJson(filePath, data) {
  const directory = path.dirname(filePath);
  const tmpPath = getTmpPath(filePath);
  const backupPath = getBackupPath(filePath);

  await fs.mkdir(directory, { recursive: true });

  try {
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');

    try {
      await fs.rename(tmpPath, filePath);
      return;
    } catch (error) {
      if (error?.code !== 'EEXIST' && error?.code !== 'EPERM') throw error;

      try {
        await fs.rename(filePath, backupPath);
      } catch (backupError) {
        if (backupError?.code !== 'ENOENT') throw backupError;
      }

      await fs.rename(tmpPath, filePath);
      await fs.rm(backupPath, { force: true });
    }
  } catch (error) {
    try {
      await fs.rm(tmpPath, { force: true });
    } catch {
      // best-effort cleanup
    }

    throw error;
  }
}
