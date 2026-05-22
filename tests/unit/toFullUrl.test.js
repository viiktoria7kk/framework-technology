import { describe, it, expect } from 'vitest';
import toFullUrl from '../../utils/toFullUrl.js';

function makeRequest({ host = 'localhost:3000', proto = 'http', forwarded = null } = {}) {
  return {
    protocol: proto,
    headers: {
      host,
      ...(forwarded ? { 'x-forwarded-proto': forwarded } : {}),
    },
  };
}

describe('toFullUrl', () => {
  it('returns null for null input', () => {
    expect(toFullUrl(makeRequest(), null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(toFullUrl(makeRequest(), undefined)).toBeNull();
  });

  it('returns null for non-string input', () => {
    expect(toFullUrl(makeRequest(), 42)).toBeNull();
  });

  it('returns empty string for empty input', () => {
    expect(toFullUrl(makeRequest(), '')).toBe('');
  });

  it('returns full http URL unchanged', () => {
    const url = 'http://cdn.example.com/img.jpg';
    expect(toFullUrl(makeRequest(), url)).toBe(url);
  });

  it('returns full https URL unchanged', () => {
    const url = 'https://cdn.example.com/img.jpg';
    expect(toFullUrl(makeRequest(), url)).toBe(url);
  });

  it('prepends origin to path starting with slash', () => {
    const result = toFullUrl(makeRequest({ host: 'api.test:3000' }), '/uploads/img.png');
    expect(result).toBe('http://api.test:3000/uploads/img.png');
  });

  it('prepends origin with trailing slash to relative path', () => {
    const result = toFullUrl(makeRequest({ host: 'api.test:3000' }), 'uploads/img.png');
    expect(result).toBe('http://api.test:3000/uploads/img.png');
  });

  it('uses x-forwarded-proto for scheme', () => {
    const result = toFullUrl(
      makeRequest({ host: 'api.test', forwarded: 'https' }),
      '/img.png'
    );
    expect(result).toBe('https://api.test/img.png');
  });

  it('handles multiple comma-separated forwarded-proto values', () => {
    const result = toFullUrl(
      makeRequest({ host: 'api.test', forwarded: 'https, http' }),
      '/img.png'
    );
    expect(result).toBe('https://api.test/img.png');
  });

  it('returns raw value when host is missing', () => {
    const req = { protocol: 'http', headers: {} };
    expect(toFullUrl(req, '/img.png')).toBe('/img.png');
  });
});
