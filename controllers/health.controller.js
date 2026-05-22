import HTTP from '#constants/httpStatus';
import itemEventsService from '#services/itemEvents.service';

function getHealth(request, reply) {
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/health' });
  reply.code(HTTP.OK).send({ status: 'ok' });
}

function getHealthDetails(request, reply) {
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/health/details' });
  reply.code(HTTP.OK).send({
    pid: process.pid,
    nodeVersion: process.version,
    platform: process.platform,
    uptime: Math.floor(process.uptime()),
    memoryUsage: process.memoryUsage(),
  });
}

export default {
  getHealth,
  getHealthDetails,
};
