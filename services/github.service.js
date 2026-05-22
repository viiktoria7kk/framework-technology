import fs from 'node:fs/promises';
import path from 'node:path';


const GITHUB_API_BASE_URL = 'https://api.github.com';
const REST_SEARCH_LIMIT = 10;
const CONTRIBUTORS_PAGE_SIZE = 100;
const REQUEST_TIMEOUT_MS = 10_000;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000];
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_FILE_PATH = path.join(process.cwd(), 'data', 'cache', 'github-shared-repos.json');

function normalizeRepoSlug(repo) {
  if (typeof repo !== 'string') return null;

  const trimmed = repo.trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) return null;

  const [owner, name] = trimmed.split('/');
  return { owner, name, fullName: `${owner}/${name}` };
}

function getGithubHeaders(token, isGraphql = false) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Technology-Framework-Lab',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (isGraphql) {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function buildCacheKey(version, repoSlug) {
  return `${version}:${repoSlug}`;
}

async function readSharedReposCache(repoSlug, version) {
  try {
    const raw = await fs.readFile(CACHE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const entry = parsed?.entries?.[buildCacheKey(version, repoSlug)];

    if (!entry || !Number.isFinite(entry.expiresAt) || Date.now() > entry.expiresAt) {
      return null;
    }

    return entry.data ?? null;
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    return null;
  }
}

async function writeSharedReposCache(repoSlug, data, version) {
  let existing = { entries: {} };

  try {
    const raw = await fs.readFile(CACHE_FILE_PATH, 'utf8');
    existing = JSON.parse(raw);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }

  existing.entries ??= {};
  existing.entries[buildCacheKey(version, repoSlug)] = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  };

  await fs.mkdir(path.dirname(CACHE_FILE_PATH), { recursive: true });
  await fs.writeFile(CACHE_FILE_PATH, JSON.stringify(existing, null, 2), 'utf8');
}

async function fetchJson(url, options = {}) {
  const { token, method = 'GET', body, isGraphql = false } = options;
  let lastError = null;

  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method,
        headers: getGithubHeaders(token, isGraphql),
        signal: controller.signal,
        body,
      });

      if (!response.ok) {
        const text = await response.text();
        const error = new Error(`GitHub request failed with status ${response.status}`);
        error.statusCode = response.status;
        error.details = text;
        throw error;
      }

      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_DELAYS_MS.length - 1) break;
      await sleep(RETRY_DELAYS_MS[attempt]);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError ?? new Error('GitHub request failed');
}

async function fetchRestPages(url, token) {
  const results = [];
  let page = 1;

  while (true) {
    const pageUrl = new URL(url);
    pageUrl.searchParams.set('per_page', String(CONTRIBUTORS_PAGE_SIZE));
    pageUrl.searchParams.set('page', String(page));

    const pageData = await fetchJson(pageUrl.toString(), { token });
    if (!Array.isArray(pageData) || pageData.length === 0) break;

    results.push(...pageData);

    if (pageData.length < CONTRIBUTORS_PAGE_SIZE) break;
    page += 1;
  }

  return results;
}

async function fetchRepoRest(owner, name, token) {
  return await fetchJson(`${GITHUB_API_BASE_URL}/repos/${owner}/${name}`, { token });
}

async function fetchContributorsRest(owner, name, token) {
  const contributors = await fetchRestPages(
    `${GITHUB_API_BASE_URL}/repos/${owner}/${name}/contributors`,
    token
  );

  return contributors
    .map((contributor) => contributor?.login)
    .filter((login) => typeof login === 'string' && login.length > 0);
}

async function searchCandidatesRest(query, token) {
  const searchUrl = new URL(`${GITHUB_API_BASE_URL}/search/repositories`);
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('sort', 'stars');
  searchUrl.searchParams.set('order', 'desc');
  searchUrl.searchParams.set('per_page', String(REST_SEARCH_LIMIT));

  const payload = await fetchJson(searchUrl.toString(), { token });

  return Array.isArray(payload?.items)
    ? payload.items.map((item) => ({
        fullName: item.full_name,
        htmlUrl: item.html_url,
        primaryLanguage: item?.language ?? null,
        stars: item?.stargazers_count ?? 0,
      }))
    : [];
}

async function fetchRepoGraphql(owner, name, token) {
  if (!token) return null;

  const query = `
    query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        nameWithOwner
        url
        primaryLanguage {
          name
        }
      }
    }
  `;

  const payload = await fetchJson(
    `${GITHUB_API_BASE_URL}/graphql`,
    {
      token,
      method: 'POST',
      body: JSON.stringify({ query, variables: { owner, name } }),
      isGraphql: true,
    }
  );

  return payload?.data?.repository ?? null;
}

async function searchCandidatesGraphql(language, fullName, token) {
  if (!token) return null;

  const queryValue = language
    ? `language:${language} fork:false archived:false`
    : 'fork:false archived:false';

  const query = `
    query($query: String!, $first: Int!) {
      search(query: $query, type: REPOSITORY, first: $first) {
        nodes {
          ... on Repository {
            nameWithOwner
            url
            primaryLanguage {
              name
            }
            stargazerCount
          }
        }
      }
    }
  `;

  const payload = await fetchJson(
    `${GITHUB_API_BASE_URL}/graphql`,
    {
      token,
      method: 'POST',
      body: JSON.stringify({ query, variables: { query: queryValue, first: REST_SEARCH_LIMIT } }),
      isGraphql: true,
    }
  );

  return Array.isArray(payload?.data?.search?.nodes)
    ? payload.data.search.nodes
        .filter((node) => node?.nameWithOwner && node.nameWithOwner !== fullName)
        .map((node) => ({
          fullName: node.nameWithOwner,
          htmlUrl: node.url,
          primaryLanguage: node?.primaryLanguage?.name ?? null,
          stars: node?.stargazerCount ?? 0,
        }))
    : [];
}

function buildRepositorySearchQuery(language) {
  return [language ? `language:${language}` : null, 'fork:false', 'archived:false']
    .filter(Boolean)
    .join(' ');
}

async function scoreRepositories(targetContributors, candidates, token) {
  const targetSet = new Set(targetContributors);

  const scored = await Promise.all(
    candidates.map(async (candidate) => {
      const [owner, name] = candidate.fullName.split('/');
      const contributorLogins = await fetchContributorsRest(owner, name, token);
      const sharedContributors = contributorLogins.filter((login) => targetSet.has(login)).length;

      return {
        fullName: candidate.fullName,
        htmlUrl: candidate.htmlUrl,
        sharedContributors,
        stars: candidate.stars ?? 0,
      };
    })
  );

  return scored
    .sort((left, right) => {
      if (right.sharedContributors !== left.sharedContributors) {
        return right.sharedContributors - left.sharedContributors;
      }

      if (right.stars !== left.stars) {
        return right.stars - left.stars;
      }

      return left.fullName.localeCompare(right.fullName);
    })
    .slice(0, 5)
    .map(({ fullName, htmlUrl, sharedContributors }) => ({
      fullName,
      htmlUrl,
      sharedContributors,
    }));
}

async function buildSharedReposRest(repoSlug, token) {
  const repo = normalizeRepoSlug(repoSlug);
  if (!repo) return null;

  const cached = await readSharedReposCache(repo.fullName, 'v1');
  if (cached) return cached;

  const repoInfo = await fetchRepoRest(repo.owner, repo.name, token);
  const targetContributors = await fetchContributorsRest(repo.owner, repo.name, token);

  const language = repoInfo?.language ?? null;
  const candidates = (await searchCandidatesRest(buildRepositorySearchQuery(language), token)).filter(
    (candidate) => candidate.fullName !== repo.fullName
  );
  const items = await scoreRepositories(targetContributors, candidates, token);

  const result = {
    repo: repo.fullName,
    totalContributors: targetContributors.length,
    items,
  };

  await writeSharedReposCache(repo.fullName, result, 'v1');

  return result;
}

async function buildSharedReposGraphql(repoSlug, token) {
  const repo = normalizeRepoSlug(repoSlug);
  if (!repo) return null;

  const cached = await readSharedReposCache(repo.fullName, 'v2');
  if (cached) return cached;

  let language = null;

  if (token) {
    try {
      const repoInfoGraphql = await fetchRepoGraphql(repo.owner, repo.name, token);
      language = repoInfoGraphql?.primaryLanguage?.name ?? null;
    } catch {
      language = null;
    }
  }

  if (!language) {
    const repoInfoRest = await fetchRepoRest(repo.owner, repo.name, token);
    language = repoInfoRest?.language ?? null;
  }

  const targetContributors = await fetchContributorsRest(repo.owner, repo.name, token);

  let candidates = [];
  if (token) {
    try {
      candidates = await searchCandidatesGraphql(language, repo.fullName, token);
    } catch {
      candidates = [];
    }
  }

  if (!Array.isArray(candidates) || candidates.length === 0) {
    candidates = await searchCandidatesRest(buildRepositorySearchQuery(language), token);
  }

  const filteredCandidates = candidates.filter((candidate) => candidate.fullName !== repo.fullName);
  const items = await scoreRepositories(targetContributors, filteredCandidates, token);

  const result = {
    repo: repo.fullName,
    totalContributors: targetContributors.length,
    items,
  };

  await writeSharedReposCache(repo.fullName, result, 'v2');

  return result;
}

export default {
  buildSharedReposRest,
  buildSharedReposGraphql,
  normalizeRepoSlug,
};
