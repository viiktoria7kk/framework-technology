export const REDIS_KEYS = {
  REFERENCE: 'reference:data',
  ITEMS_PAGE: (page, limit) => `items:page:${page}:limit:${limit}`,
  ITEMS_PATTERN: 'items:*',
  GITHUB: (version, repoSlug) => `github:${version}:${repoSlug}`,
};

export const REDIS_TTL = {
  REFERENCE: 120,
  ITEMS: 24 * 60 * 60,
  GITHUB: 10 * 60,
};
