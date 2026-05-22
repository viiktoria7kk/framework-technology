import path from 'node:path';
import backupService from '#services/backup.service';

export default async function backupItemsOnStartup({
  itemRepository,
  backupsRootDir = path.join(process.cwd(), 'data', 'backups'),
  keepLast = 5,
  log = console,
} = {}) {
  try {
    const items = await itemRepository.findAll();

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
        processedItems: backupInfo.processedFiles,
      },
      'Startup gzip backup completed.'
    );
  } catch (error) {
    log.warn?.({ err: error }, 'Startup backup failed.');
  }
}
