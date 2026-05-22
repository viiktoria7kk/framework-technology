import { REDIS_KEYS, REDIS_TTL } from '#constants/redisKeys';

const FETCH_TIMEOUT_MS = 5_000;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000];
const DEFAULT_EXTERNAL_REFERENCE_URL = 'http://127.0.0.1:3001/courses';

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function toReferenceList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.courses)) return payload.courses;
  return [];
}

async function fetchReferenceFromExternal(externalReferenceUrl) {
  const requestUrl = externalReferenceUrl || DEFAULT_EXTERNAL_REFERENCE_URL;
  const maxRetries = RETRY_DELAYS_MS.length;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(requestUrl, {
        method: 'GET',
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`External service responded with status ${response.status}`);
      }

      const json = await response.json();
      return toReferenceList(json);
    } catch (error) {
      if (attempt === maxRetries) {
        throw error;
      }

      await sleep(RETRY_DELAYS_MS[attempt]);
    } finally {
      clearTimeout(timeout);
    }
  }

  return [];
}

export function createReferenceStore(redis) {
  async function getReferenceList(externalReferenceUrl) {
    const cached = await redis.get(REDIS_KEYS.REFERENCE);
    if (cached) return JSON.parse(cached);

    try {
      const list = await fetchReferenceFromExternal(externalReferenceUrl);
      await redis.set(REDIS_KEYS.REFERENCE, JSON.stringify(list), 'EX', REDIS_TTL.REFERENCE);
      return list;
    } catch {
      return null;
    }
  }

  return { getReferenceList };
}
