import itemRepository from '#repositories/item.repository';
import itemEventsService from '#services/itemEvents.service';
import toFullUrl from '#utils/toFullUrl';

function sendJson(socket, payload, log) {
  if (!socket || socket.readyState !== socket.OPEN) return;

  try {
    socket.send(JSON.stringify(payload));
  } catch (error) {
    log.warn?.({ err: error }, 'Failed to send websocket payload.');
  }
}

async function itemWsRoutes(fastify) {
  const clients = new Set();

  const broadcast = (payload) => {
    for (const socket of clients) {
      sendJson(socket, payload, fastify.log);
    }
  };

  const onCreated = (payload) => broadcast(payload);
  const onUpdated = (payload) => broadcast(payload);
  const onDeleted = (payload) => broadcast(payload);
  const onEndpointHit = (payload) => broadcast(payload);

  itemEventsService.bus.on(itemEventsService.EVENTS.CREATED, onCreated);
  itemEventsService.bus.on(itemEventsService.EVENTS.UPDATED, onUpdated);
  itemEventsService.bus.on(itemEventsService.EVENTS.DELETED, onDeleted);
  itemEventsService.bus.on(itemEventsService.EVENTS.ENDPOINT_HIT, onEndpointHit);

  fastify.addHook('onClose', (_instance, done) => {
    itemEventsService.bus.off(itemEventsService.EVENTS.CREATED, onCreated);
    itemEventsService.bus.off(itemEventsService.EVENTS.UPDATED, onUpdated);
    itemEventsService.bus.off(itemEventsService.EVENTS.DELETED, onDeleted);
    itemEventsService.bus.off(itemEventsService.EVENTS.ENDPOINT_HIT, onEndpointHit);

    for (const socket of clients) {
      try {
        socket.close();
      } catch {
        // ignore close errors during shutdown
      }
    }

    clients.clear();
    done();
  });

  fastify.get('/items/ws', { websocket: true }, async (socket, request) => {
    clients.add(socket);
    itemEventsService.emitEndpointHit({ method: 'WS', endpoint: '/items/ws' });

    socket.on('close', () => {
      clients.delete(socket);
    });

    socket.on('error', (error) => {
      request.log.warn({ err: error }, 'WebSocket connection error.');
      clients.delete(socket);
    });

    try {
      const items = await itemRepository.findAll();
      const normalized = items.map((item) => ({
        ...item,
        image: toFullUrl(request, item.image),
      }));
      sendJson(socket, { event: 'snapshot', data: normalized }, request.log);
    } catch (error) {
      request.log.warn({ err: error }, 'Failed to send initial websocket snapshot.');
      sendJson(socket, { event: 'snapshot', data: [] }, request.log);
    }
  });
}

export default itemWsRoutes;
