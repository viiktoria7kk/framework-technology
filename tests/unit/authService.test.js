import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAuthService } from '../../services/auth.service.js';

vi.mock('argon2', () => ({
  default: {
    hash: vi.fn(async (pwd) => `hashed:${pwd}`),
    verify: vi.fn(async (hash, pwd) => hash === `hashed:${pwd}`),
  },
}));

function makeDb({ existingUser = null, insertId = 1 } = {}) {
  return {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(existingUser ? [existingUser] : []),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockResolvedValue([{ insertId }]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
  };
}

function makeRedis() {
  const store = new Map();
  return {
    get: vi.fn(async (key) => store.get(key) ?? null),
    set: vi.fn(async (key, value) => {
      store.set(key, value);
      return 'OK';
    }),
    del: vi.fn(async (key) => {
      store.delete(key);
      return 1;
    }),
    _store: store,
  };
}

describe('createAuthService', () => {
  describe('register', () => {
    it('creates a new user and returns id + email', async () => {
      const db = makeDb({ existingUser: null, insertId: 42 });
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      const result = await svc.register({ email: 'user@test.com', password: 'pass123' });

      expect(result).toEqual({ id: 42, email: 'user@test.com' });
      expect(db.insert).toHaveBeenCalled();
    });

    it('throws 409 when email already exists', async () => {
      const existing = { id: 1, email: 'user@test.com', password: 'hashed:pass' };
      const db = makeDb({ existingUser: existing });
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      const err = await svc.register({ email: 'user@test.com', password: 'pass' }).catch((e) => e);

      expect(err).toBeInstanceOf(Error);
      expect(err.statusCode).toBe(409);
      expect(err.message).toMatch(/already in use/i);
    });
  });

  describe('login', () => {
    it('returns user data for valid credentials', async () => {
      const existing = { id: 5, email: 'user@test.com', password: 'hashed:secret' };
      const db = makeDb({ existingUser: existing });
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      const result = await svc.login({ email: 'user@test.com', password: 'secret' });

      expect(result).toEqual({ id: 5, email: 'user@test.com' });
    });

    it('throws 401 when user not found', async () => {
      const db = makeDb({ existingUser: null });
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      const err = await svc.login({ email: 'nobody@test.com', password: 'pass' }).catch((e) => e);

      expect(err.statusCode).toBe(401);
    });

    it('throws 401 for wrong password', async () => {
      const existing = { id: 1, email: 'user@test.com', password: 'hashed:correct' };
      const db = makeDb({ existingUser: existing });
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      const err = await svc.login({ email: 'user@test.com', password: 'wrong' }).catch((e) => e);

      expect(err.statusCode).toBe(401);
    });
  });

  describe('refresh token operations', () => {
    it('saves, retrieves and deletes refresh token', async () => {
      const db = makeDb();
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      await svc.saveRefreshToken(7, 'token-abc');
      const stored = await svc.getRefreshToken(7);
      expect(stored).toBe('token-abc');

      await svc.deleteRefreshToken(7);
      const afterDelete = await svc.getRefreshToken(7);
      expect(afterDelete).toBeNull();
    });
  });

  describe('blacklistToken', () => {
    it('calls redis.set when ttl > 0', async () => {
      const db = makeDb();
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      await svc.blacklistToken('jti-123', 300);

      expect(redis.set).toHaveBeenCalledWith('blacklist:jti-123', '1', 'EX', 300);
    });

    it('does nothing when ttl is 0 or negative', async () => {
      const db = makeDb();
      const redis = makeRedis();
      const svc = createAuthService({ db, redis });

      await svc.blacklistToken('jti-abc', 0);

      expect(redis.set).not.toHaveBeenCalled();
    });
  });
});
