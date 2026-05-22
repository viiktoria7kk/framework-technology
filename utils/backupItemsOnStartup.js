import path from 'node:path';
import backupService from '#services/backup.service';

/**
 * Backup items on server startup.
 *
 * Exceptional situations handled:
 * - MongoDB item backup when itemRepository is available
 * - `data/backups/` missing -> auto-created
 * - more than `keepLast` backup archives -> older archives are deleted
 */
export default async function backupItemsOnStartup({
  itemRepository = null,
  backupsRootDir = path.join(process.cwd(), 'data', 'backups'),
  keepLast = 5,
  log = console,
} = {}) {
  try {
    const items = itemRepository ? await itemRepository.findAll() : null;
    const backupInfo = await backupService.createStartupBackup({
      items,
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
