import { describe, it, expect } from 'vitest';
import { REDIS_KEYS, REDIS_TTL } from '../../constants/redisKeys.js';

describe('REDIS_KEYS', () => {
  it('REFERENCE is a fixed string', () => {
    expect(REDIS_KEYS.REFERENCE).toBe('reference:data');
  });

  it('ITEMS_PATTERN is a glob', () => {
    expect(REDIS_KEYS.ITEMS_PATTERN).toBe('items:*');
  });

  it('ITEMS_PAGE generates key with page and limit', () => {
    expect(REDIS_KEYS.ITEMS_PAGE(2, 10)).toBe('items:page:2:limit:10');
  });

  it('GITHUB generates key with version and slug', () => {
    expect(REDIS_KEYS.GITHUB('v1', 'facebook/react')).toBe('github:v1:facebook/react');
  });

  it('BLACKLIST generates key with jti', () => {
    expect(REDIS_KEYS.BLACKLIST('abc-123')).toBe('blacklist:abc-123');
  });

  it('REFRESH_TOKEN generates key with userId', () => {
    expect(REDIS_KEYS.REFRESH_TOKEN(42)).toBe('refresh:42');
  });
});

describe('REDIS_TTL', () => {
  it('REFERENCE is 120 seconds', () => {
    expect(REDIS_TTL.REFERENCE).toBe(120);
  });

  it('ITEMS is 24 hours in seconds', () => {
    expect(REDIS_TTL.ITEMS).toBe(24 * 60 * 60);
  });

  it('REFRESH is 7 days in seconds', () => {
    expect(REDIS_TTL.REFRESH).toBe(7 * 24 * 60 * 60);
  });

  it('ACCESS is 15 minutes in seconds', () => {
    expect(REDIS_TTL.ACCESS).toBe(15 * 60);
  });
});
