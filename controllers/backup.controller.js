import fs from 'node:fs';
import fsPromises from 'node:fs/promises';

import ERROR_MESSAGES from '#constants/errorMessages';
import HTTP from '#constants/httpStatus';
import backupService from '#services/backup.service';
import itemEventsService from '#services/itemEvents.service';

async function getBackupByTimestamp(request, reply) {
  const { timestamp } = request.params;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/backups/:timestamp', timestamp });
  const archivePath = backupService.getBackupArchivePath({ timestamp });

  if (!archivePath) {
    return reply.notFound(ERROR_MESSAGES.BACKUP_NOT_FOUND);
  }

  try {
    await fsPromises.access(archivePath, fs.constants.R_OK);
  } catch {
    return reply.notFound(ERROR_MESSAGES.BACKUP_NOT_FOUND);
  }

  const stream = fs.createReadStream(archivePath);
  stream.on('error', (error) => {
    request.log.error({ err: error, archivePath }, 'Failed to read backup archive.');
  });

  return reply
    .type('application/gzip')
    .header('Content-Disposition', `attachment; filename="${timestamp}.gz"`)
    .code(HTTP.OK)
    .send(stream);
}

export default {
  getBackupByTimestamp,
};
