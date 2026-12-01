/**
 * Client-side HTTP wrapper that exclusively calls our /api/* proxy endpoints.
 * Never contacts api.rawg.io directly or reads any API key.
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestProxyJson(path, { signal } = {}) {
  const response = await fetch(path, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload.error === 'string'
        ? payload.error
        : `Error HTTP ${response.status} al consultar el servidor.`;
    throw new ApiError(message, response.status);
  }

  return payload;
}

export async function fetchPopularGames({
  page = 1,
  pageSize = 12,
  ordering = '-added',
  search = '',
  genres = '',
  platforms = '',
  signal
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    ordering
  });

  const cleanSearch = typeof search === 'string' ? search.trim() : '';
  if (cleanSearch) {
    params.set('search', cleanSearch);
  }
  if (genres) {
    params.set('genres', String(genres));
  }
  if (platforms) {
    params.set('platforms', String(platforms));
  }

  return requestProxyJson(`/api/games?${params.toString()}`, { signal });
}

export async function fetchGenres({ signal } = {}) {
  return requestProxyJson('/api/genres', { signal });
}

export async function fetchPlatforms({ signal } = {}) {
  return requestProxyJson('/api/platforms', { signal });
}

export async function fetchGameDetail(idOrSlug, { signal } = {}) {
  const cleanId = encodeURIComponent(String(idOrSlug || '').trim());
  return requestProxyJson(`/api/games/${cleanId}`, { signal });
}
