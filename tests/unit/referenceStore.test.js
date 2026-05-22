import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createReferenceStore } from '../../utils/referenceStore.js';

function makeRedis(cachedValue = null) {
  return {
    get: vi.fn(async () => cachedValue),
    set: vi.fn(async () => 'OK'),
  };
}

describe('createReferenceStore', () => {
  let fetchSpy;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getReferenceList — cache hit', () => {
    it('returns cached data without calling external service', async () => {
      const cached = [{ id: 1, name: 'Math' }];
      const redis = makeRedis(JSON.stringify(cached));
      const store = createReferenceStore(redis);

      const result = await store.getReferenceList('http://example.com/courses');

      expect(result).toEqual(cached);
      expect(redis.get).toHaveBeenCalledTimes(1);
      expect(redis.set).not.toHaveBeenCalled();
    });
  });

  describe('getReferenceList — cache miss', () => {
    it('fetches from external, caches and returns list', async () => {
      const redis = makeRedis(null);
      const externalData = [{ id: 10, name: 'Physics' }];

      fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: async () => externalData,
      });

      const store = createReferenceStore(redis);
      const result = await store.getReferenceList('http://example.com/courses');

      expect(result).toEqual(externalData);
      expect(redis.set).toHaveBeenCalledTimes(1);
    });

    it('handles { courses: [...] } response shape', async () => {
      const redis = makeRedis(null);

      fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: async () => ({ courses: [{ id: 1, name: 'Bio' }] }),
      });

      const store = createReferenceStore(redis);
      const result = await store.getReferenceList('http://example.com/courses');

      expect(result).toEqual([{ id: 1, name: 'Bio' }]);
    });

    it('returns null when external service fails', async () => {
      const redis = makeRedis(null);

      fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));

      const store = createReferenceStore(redis);
      const result = await store.getReferenceList('http://example.com/courses');

      expect(result).toBeNull();
    });

    it('returns null when external service returns non-ok status', async () => {
      const redis = makeRedis(null);

      fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: false,
        status: 503,
      });

      const store = createReferenceStore(redis);
      const result = await store.getReferenceList('http://example.com/courses');

      expect(result).toBeNull();
    });
  });
});
