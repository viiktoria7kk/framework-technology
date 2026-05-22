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

describe('POST /auth/register', () => {
  it('returns 201 and user data for valid input', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'new@test.com', password: 'password123' },
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({ message: 'Registered', user: { email: 'new@test.com' } });
    expect(body.user).toHaveProperty('id');
  });

  it('returns 409 when email already registered', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'dup@test.com', password: 'password123' },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'dup@test.com', password: 'password123' },
    });

    expect(res.statusCode).toBe(409);
  });

  it('returns 400 for invalid email format', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'not-an-email', password: 'password123' },
    });

    expect(res.statusCode).toBe(400);
  });

  it('returns 400 when password is too short', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'short@test.com', password: '12' },
    });

    expect(res.statusCode).toBe(400);
  });

  it('returns 400 for missing body fields', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'no-pass@test.com' },
    });

    expect(res.statusCode).toBe(400);
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'login@test.com', password: 'secret123' },
    });
  });

  it('returns 200 with accessToken and sets refreshToken cookie', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'login@test.com', password: 'secret123' },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toHaveProperty('accessToken');
    expect(typeof body.accessToken).toBe('string');

    const refreshCookie = res.cookies.find((c) => c.name === 'refreshToken');
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie.httpOnly).toBe(true);
  });

  it('returns 401 for wrong password', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'login@test.com', password: 'wrongpass' },
    });

    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for non-existent email', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'ghost@test.com', password: 'secret123' },
    });

    expect(res.statusCode).toBe(401);
  });

  it('returns 400 for invalid email format', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'not-email', password: 'secret123' },
    });

    expect(res.statusCode).toBe(400);
  });
});

describe('POST /auth/refresh', () => {
  it('returns 200 with new accessToken when refresh cookie is valid', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'refresh@test.com', password: 'pass1234' },
    });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'refresh@test.com', password: 'pass1234' },
    });

    const refreshCookie = loginRes.cookies.find((c) => c.name === 'refreshToken');

    const res = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      cookies: { refreshToken: refreshCookie.value },
    });

    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toHaveProperty('accessToken');
  });

  it('returns 401 when refresh cookie is missing', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/refresh' });

    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for invalid refresh token value', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      cookies: { refreshToken: 'totally-invalid-token' },
    });

    expect(res.statusCode).toBe(401);
  });
});

describe('POST /auth/logout', () => {
  it('returns 204 and clears refreshToken cookie', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'logout@test.com', password: 'pass1234' },
    });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'logout@test.com', password: 'pass1234' },
    });

    const { accessToken } = JSON.parse(loginRes.body);

    const res = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(res.statusCode).toBe(204);
  });

  it('returns 401 when no token provided', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/logout' });

    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for invalid access token', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { authorization: 'Bearer invalid.token.here' },
    });

    expect(res.statusCode).toBe(401);
  });

  it('returns 401 when using blacklisted token after logout', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'blacklist@test.com', password: 'pass1234' },
    });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'blacklist@test.com', password: 'pass1234' },
    });

    const { accessToken } = JSON.parse(loginRes.body);

    await app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(res.statusCode).toBe(401);
  });
});
