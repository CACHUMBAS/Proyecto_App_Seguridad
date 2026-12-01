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

export async function fetchPopularGames({ page = 1, pageSize = 12, ordering = '-added', signal } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    ordering
  });

  const response = await fetch(`/api/games?${params.toString()}`, {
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
        : `Error HTTP ${response.status} al cargar videojuegos.`;
    throw new ApiError(message, response.status);
  }

  return payload;
}
