import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp, clearDatabase, ensureTestTablesExist } from './helpers.js';

let app;

beforeAll(async () => {
  await ensureTestTablesExist();
  app = await createTestApp();
});

afterAll(async () => {
  if (app) await app.close();
});

beforeEach(async () => {
  await clearDatabase(app);
});

describe('GET /api/v1/health', () => {
  it('returns 200 with status ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });

    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ status: 'ok' });
  });
});

describe('GET /api/v1/health/details', () => {
  it('returns 401 when x-api-key is missing', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/health/details' });

    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for wrong x-api-key', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/health/details',
      headers: { 'x-api-key': 'wrong-key' },
    });

    expect(res.statusCode).toBe(401);
  });

  it('returns 200 with process info for correct x-api-key', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/health/details',
      headers: { 'x-api-key': process.env.ADMIN_API_KEY },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toHaveProperty('pid');
    expect(body).toHaveProperty('uptime');
    expect(body).toHaveProperty('memoryUsage');
    expect(body).toHaveProperty('nodeVersion');
  });
});

describe('404 for unknown routes', () => {
  it('returns 404 for non-existent route', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/does-not-exist' });

    expect(res.statusCode).toBe(404);
  });
});
