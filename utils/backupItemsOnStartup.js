import path from 'node:path';
import backupService from '#services/backup.service';

/**
 * Backup items on server startup.
 *
 * Exceptional situations handled:
 * - `data/items/` missing -> backup is skipped
 * - `data/backups/` missing -> auto-created
 * - more than `keepLast` backup archives -> older archives are deleted
 * - tmp/bak files are ignored (`*.tmp.json`, `*.bak.json`)
 */
export default async function backupItemsOnStartup({
  itemsDir = path.join(process.cwd(), 'data', 'items'),
  backupsRootDir = path.join(process.cwd(), 'data', 'backups'),
  keepLast = 5,
  log = console,
} = {}) {
  try {
    const backupInfo = await backupService.createStartupBackup({
      itemsDir,
      backupsDir: backupsRootDir,
      keepLast,
      log,
    });

    if (!backupInfo) return;

    log.info?.(
      {
        backupFile: path.join('data', 'backups', backupInfo.backupFileName),
        processedFiles: backupInfo.processedFiles,
      },
      'Startup gzip backup completed.'
    );
  } catch (error) {
    log.warn?.({ err: error }, 'Startup backup failed.');
  }
}
