import backupController from '#controllers/backup.controller';
import backupTimestampParamsSchema from '#schemas/backupTimestampParams.schema';
import ERROR_MESSAGES from '#constants/errorMessages';

async function backupRoutes(fastify) {
  fastify.get(
    '/backups/:timestamp',
    {
      onRequest: (request, reply, done) => {
        const header = request.headers['x-api-key'];
        const apiKey = Array.isArray(header) ? header[0] : header;

        if (!apiKey || apiKey !== fastify.config.ADMIN_API_KEY) {
          reply.unauthorized(ERROR_MESSAGES.UNAUTHORIZED);
          return;
        }

        done();
      },
      schema: {
        tags: ['backups'],
        summary: 'Download compressed startup backup by timestamp',
        params: backupTimestampParamsSchema,
        response: {
          200: { type: 'string' },
        },
      },
    },
    backupController.getBackupByTimestamp
  );
}

export default backupRoutes;
