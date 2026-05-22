import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp, clearDatabase, ensureTestTablesExist, registerAndLogin } from './helpers.js';

let app;
let accessToken;

beforeAll(async () => {
  await ensureTestTablesExist();
  app = await createTestApp();
});

afterAll(async () => {
  if (app) await app.close();
});

beforeEach(async () => {
  await clearDatabase(app);
  const auth = await registerAndLogin(app);
  accessToken = auth.accessToken;
});

describe('GET /api/v1/students', () => {
  it('returns 200 with empty list when no students exist', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/students' });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({ count: 0, items: [] });
  });

  it('returns students filtered by course', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Alice', course: 1, grades: [90, 85] },
    });

    await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Bob', course: 2, grades: [70] },
    });

    const res = await app.inject({ method: 'GET', url: '/api/v1/students?course=1' });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.count).toBe(1);
    expect(body.items[0].name).toBe('Alice');
  });
});

describe('POST /api/v1/students', () => {
  it('returns 201 with created student when authenticated', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Charlie', course: 3, grades: [95, 88, 92] },
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.message).toBe('Created');
    expect(body.student).toMatchObject({ name: 'Charlie', course: 3 });
    expect(body.student).toHaveProperty('id');
  });

  it('returns 401 when no token provided', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      payload: { name: 'Ghost', course: 1, grades: [] },
    });

    expect(res.statusCode).toBe(401);
  });

  it('returns 400 for invalid body (missing required fields)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { course: 1 },
    });

    expect(res.statusCode).toBe(400);
  });
});

describe('PATCH /api/v1/students/:id', () => {
  it('returns 200 with updated student', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Dave', course: 1, grades: [80] },
    });

    const { student } = JSON.parse(created.body);

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/v1/students/${student.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Dave Updated' },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.student.name).toBe('Dave Updated');
  });

  it('returns 404 when student not found', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/v1/students/99999',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Nobody' },
    });

    expect(res.statusCode).toBe(404);
  });

  it('returns 401 without auth token', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/v1/students/1',
      payload: { name: 'Unauthorized' },
    });

    expect(res.statusCode).toBe(401);
  });
});

describe('DELETE /api/v1/students/:id', () => {
  it('returns 204 after successful deletion', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/students',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Eve', course: 2, grades: [] },
    });

    const { student } = JSON.parse(created.body);

    const res = await app.inject({
      method: 'DELETE',
      url: `/api/v1/students/${student.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(res.statusCode).toBe(204);
  });

  it('returns 404 when student does not exist', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: '/api/v1/students/99999',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(res.statusCode).toBe(404);
  });

  it('returns 401 without auth token', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: '/api/v1/students/1',
    });

    expect(res.statusCode).toBe(401);
  });
});
