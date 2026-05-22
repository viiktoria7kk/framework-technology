import { EventEmitter } from 'node:events';

const bus = new EventEmitter();

const EVENTS = {
  CREATED: 'created',
  UPDATED: 'updated',
  DELETED: 'deleted',
  ENDPOINT_HIT: 'endpoint-hit',
};

function emitCreated(data) {
  bus.emit(EVENTS.CREATED, { event: EVENTS.CREATED, data });
}

function emitUpdated(data) {
  bus.emit(EVENTS.UPDATED, { event: EVENTS.UPDATED, data });
}

function emitDeleted(id) {
  bus.emit(EVENTS.DELETED, { event: EVENTS.DELETED, id });
}

function emitEndpointHit(data) {
  bus.emit(EVENTS.ENDPOINT_HIT, { event: EVENTS.ENDPOINT_HIT, data });
}

export default {
  EVENTS,
  bus,
  emitCreated,
  emitUpdated,
  emitDeleted,
  emitEndpointHit,
};
