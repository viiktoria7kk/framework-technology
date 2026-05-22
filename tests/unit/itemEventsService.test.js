import { describe, it, expect } from 'vitest';
import itemEventsService from '../../services/itemEvents.service.js';

describe('itemEventsService', () => {
  it('emits CREATED event with correct payload', () => {
    const received = [];
    itemEventsService.bus.once(itemEventsService.EVENTS.CREATED, (payload) => {
      received.push(payload);
    });

    itemEventsService.emitCreated({ id: 1, name: 'Test' });

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      event: 'created',
      data: { id: 1, name: 'Test' },
    });
  });

  it('emits UPDATED event with correct payload', () => {
    const received = [];
    itemEventsService.bus.once(itemEventsService.EVENTS.UPDATED, (payload) => {
      received.push(payload);
    });

    itemEventsService.emitUpdated({ id: 2, name: 'Updated' });

    expect(received[0]).toMatchObject({ event: 'updated', data: { id: 2 } });
  });

  it('emits DELETED event with the id', () => {
    const received = [];
    itemEventsService.bus.once(itemEventsService.EVENTS.DELETED, (payload) => {
      received.push(payload);
    });

    itemEventsService.emitDeleted(5);

    expect(received[0]).toMatchObject({ event: 'deleted', id: 5 });
  });

  it('emits ENDPOINT_HIT event with request metadata', () => {
    const received = [];
    itemEventsService.bus.once(itemEventsService.EVENTS.ENDPOINT_HIT, (payload) => {
      received.push(payload);
    });

    itemEventsService.emitEndpointHit({ method: 'GET', endpoint: '/students' });

    expect(received[0]).toMatchObject({
      event: 'endpoint-hit',
      data: { method: 'GET', endpoint: '/students' },
    });
  });

  it('EVENTS constants match expected strings', () => {
    expect(itemEventsService.EVENTS.CREATED).toBe('created');
    expect(itemEventsService.EVENTS.UPDATED).toBe('updated');
    expect(itemEventsService.EVENTS.DELETED).toBe('deleted');
    expect(itemEventsService.EVENTS.ENDPOINT_HIT).toBe('endpoint-hit');
  });
});
