import fs from 'node:fs/promises';
import path from 'node:path';


const CACHE_TTL_MS = 120_000;
const FETCH_TIMEOUT_MS = 5_000;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000];
const DEFAULT_EXTERNAL_REFERENCE_URL = 'http://127.0.0.1:3001/courses';
const CACHE_FILE_PATH = path.join(process.cwd(), 'data', 'cache', 'reference.json');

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

async function readActiveCache() {
  try {
    const raw = await fs.readFile(CACHE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);

    if (!Number.isFinite(parsed?.expiresAt)) return null;
    if (Date.now() > parsed.expiresAt) return null;

    return toReferenceList(parsed.data);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    return null;
  }
}

async function writeCache(data) {
  const payload = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  };

  const dir = path.dirname(CACHE_FILE_PATH);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(CACHE_FILE_PATH, JSON.stringify(payload), 'utf8');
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

export default async function getReferenceList(externalReferenceUrl) {
  const cached = await readActiveCache();
  if (cached) return cached;

  try {
    const list = await fetchReferenceFromExternal(externalReferenceUrl);
    await writeCache(list);
    return list;
  } catch {
    return null;
  }
}
