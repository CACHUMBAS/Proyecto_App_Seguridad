const RAWG_BASE_URL = 'https://api.rawg.io/api';
const REQUEST_TIMEOUT_MS = 8000;
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 24;
const MAX_PAGE = 500;
const ALLOWED_ORDERINGS = new Set([
  '-added',
  '-metacritic',
  '-rating',
  '-released',
  'name'
]);

/**
 * Validates that a URL string uses HTTPS and returns null otherwise.
 */
export function toSafeHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Parses a positive integer within [min, max], returning an error object if invalid.
 */
export function parseBoundedInt(raw, fallback, { min = 1, max = 500, name = 'param' } = {}) {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: fallback };
  }
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) {
    return { ok: false, error: `El parámetro "${name}" debe ser un número entero positivo.` };
  }
  const num = Number.parseInt(str, 10);
  if (!Number.isSafeInteger(num) || num < min || num > max) {
    return {
      ok: false,
      error: `El parámetro "${name}" debe estar entre ${min} y ${max}.`
    };
  }
  return { ok: true, value: num };
}

/**
 * Validates ordering value against allowlist.
 */
export function parseOrdering(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: '-added' };
  }
  const value = String(raw).trim();
  if (!ALLOWED_ORDERINGS.has(value)) {
    return { ok: false, error: 'El parámetro "ordering" no está permitido.' };
  }
  return { ok: true, value };
}

/**
 * Validates and bounds a search query string.
 */
export function parseSearchTerm(raw) {
  if (raw === undefined || raw === null) {
    return { ok: true, value: '' };
  }
  const value = String(raw).trim();
  if (!value) {
    return { ok: true, value: '' };
  }
  if (/[\x00-\x1f\x7f]/.test(value)) {
    return { ok: false, error: 'El término de búsqueda contiene caracteres no válidos.' };
  }
  if (value.length > 100) {
    return { ok: false, error: 'El término de búsqueda no puede superar los 100 caracteres.' };
  }
  return { ok: true, value };
}

/**
 * Validates comma-separated filter IDs or slugs against a strict allowlist pattern.
 */
export function parseFilterList(raw, name, { numericOnly = false } = {}) {
  if (raw === undefined || raw === null) {
    return { ok: true, value: '' };
  }
  const value = String(raw).trim();
  if (!value) {
    return { ok: true, value: '' };
  }
  if (value.length > 80) {
    return { ok: false, error: `El parámetro "${name}" excede la longitud permitida.` };
  }
  const pattern = numericOnly ? /^\d+(,\d+)*$/ : /^[a-z0-9-]+(,[a-z0-9-]+)*$/i;
  if (!pattern.test(value)) {
    return { ok: false, error: `El parámetro "${name}" tiene un formato inválido.` };
  }
  return { ok: true, value };
}

/**
 * Validates a game numeric ID or slug against path traversal and unexpected characters.
 */
export function parseGameId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return { ok: false, error: 'Identificador de videojuego requerido.' };
  }
  const value = String(raw).trim();
  if (!value || value.length > 120 || !/^[a-z0-9-]+$/i.test(value)) {
    return { ok: false, error: 'Identificador de videojuego inválido.' };
  }
  return { ok: true, value };
}

/**
 * Sets standard security headers for API JSON responses.
 */
export function applyApiSecurityHeaders(res, cacheControl = 'no-store') {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', cacheControl);
}

/**
 * Enforces GET-only access on proxy endpoints.
 */
export function ensureGetMethod(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    applyApiSecurityHeaders(res);
    res.status(405).json({ error: 'Método no permitido. Solo se admite GET.' });
    return false;
  }
  return true;
}

/**
 * Maps RAWG upstream status codes into user-safe error responses without leaking secrets.
 */
export function mapRawgError(status) {
  if (status === 401 || status === 403) {
    return {
      status: 401,
      message: 'Credenciales de RAWG inválidas o no autorizadas.'
    };
  }
  if (status === 404) {
    return {
      status: 404,
      message: 'El recurso solicitado no existe en RAWG.'
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'Se ha alcanzado el límite de peticiones de RAWG. Inténtalo de nuevo en unos momentos.'
    };
  }
  return {
    status: 502,
    message: 'Error al comunicarse con el servicio de RAWG.'
  };
}

/**
 * Calls RAWG REST API from the server, injecting RAWG_API_KEY safely.
 */
export async function fetchFromRawg(
  endpointPath,
  queryParams = {},
  { fetchImpl = globalThis.fetch, apiKey = process.env.RAWG_API_KEY } = {}
) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración incompleta del servidor: falta RAWG_API_KEY.'
    };
  }

  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const url = new URL(`${RAWG_BASE_URL}${cleanPath}`);
  url.searchParams.set('key', apiKey.trim());

  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (!response.ok) {
      const mapped = mapRawgError(response.status);
      return {
        ok: false,
        status: mapped.status,
        error: mapped.message
      };
    }

    const data = await response.json();
    return { ok: true, status: 200, data };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        error: 'Tiempo de espera agotado al consultar RAWG.'
      };
    }
    return {
      ok: false,
      status: 502,
      error: 'No se pudo conectar con el servicio de RAWG.'
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Normalizes a RAWG games list payload and strips raw next/previous URLs that contain ?key=...
 */
export function normalizeGamesListResponse(rawgData, { page = 1, pageSize = DEFAULT_PAGE_SIZE } = {}) {
  const results = Array.isArray(rawgData?.results) ? rawgData.results : [];
  const count = Number.isFinite(rawgData?.count) ? rawgData.count : results.length;
  const totalPages = Math.max(1, Math.min(MAX_PAGE, Math.ceil(count / pageSize) || 1));

  const items = results.map((game) => ({
    id: game.id,
    slug: typeof game.slug === 'string' ? game.slug : String(game.id),
    name: typeof game.name === 'string' ? game.name : 'Sin título',
    released: typeof game.released === 'string' ? game.released : null,
    backgroundImage: toSafeHttpsUrl(game.background_image),
    metacritic: typeof game.metacritic === 'number' ? game.metacritic : null,
    rating: typeof game.rating === 'number' ? game.rating : null,
    platforms: Array.isArray(game.parent_platforms)
      ? game.parent_platforms
          .map((entry) => entry?.platform?.name)
          .filter((name) => typeof name === 'string' && name.length > 0)
      : [],
    genres: Array.isArray(game.genres)
      ? game.genres
          .map((genre) => genre?.name)
          .filter((name) => typeof name === 'string' && name.length > 0)
      : []
  }));

  return {
    page,
    pageSize,
    count,
    totalPages,
    hasNext: Boolean(rawgData?.next) && page < totalPages,
    hasPrevious: Boolean(rawgData?.previous) && page > 1,
    results: items
  };
}

/**
 * Normalizes lookup lists (genres, platforms) without exposing upstream pagination URLs.
 */
export function normalizeLookupListResponse(rawgData) {
  const results = Array.isArray(rawgData?.results) ? rawgData.results : [];
  return {
    results: results
      .filter((item) => item && item.id && typeof item.name === 'string')
      .map((item) => ({
        id: item.id,
        slug: typeof item.slug === 'string' ? item.slug : String(item.id),
        name: item.name
      }))
  };
}

/**
 * Normalizes a single RAWG game detail payload, validating external URLs.
 */
export function normalizeGameDetailResponse(game) {
  return {
    id: game?.id,
    slug: typeof game?.slug === 'string' ? game.slug : String(game?.id ?? ''),
    name: typeof game?.name === 'string' ? game.name : 'Sin título',
    released: typeof game?.released === 'string' ? game.released : null,
    backgroundImage: toSafeHttpsUrl(game?.background_image),
    backgroundImageAdditional: toSafeHttpsUrl(game?.background_image_additional),
    metacritic: typeof game?.metacritic === 'number' ? game.metacritic : null,
    rating: typeof game?.rating === 'number' ? game.rating : null,
    playtime: typeof game?.playtime === 'number' ? game.playtime : null,
    esrbRating: typeof game?.esrb_rating?.name === 'string' ? game.esrb_rating.name : null,
    website: toSafeHttpsUrl(game?.website),
    metacriticUrl: toSafeHttpsUrl(game?.metacritic_url),
    description: typeof game?.description === 'string' ? game.description : '',
    descriptionRaw: typeof game?.description_raw === 'string' ? game.description_raw : '',
    platforms: Array.isArray(game?.platforms)
      ? game.platforms
          .map((entry) => entry?.platform?.name)
          .filter((name) => typeof name === 'string' && name.length > 0)
      : [],
    genres: Array.isArray(game?.genres)
      ? game.genres
          .map((genre) => genre?.name)
          .filter((name) => typeof name === 'string' && name.length > 0)
      : [],
    developers: Array.isArray(game?.developers)
      ? game.developers
          .map((dev) => dev?.name)
          .filter((name) => typeof name === 'string' && name.length > 0)
      : [],
    publishers: Array.isArray(game?.publishers)
      ? game.publishers
          .map((pub) => pub?.name)
          .filter((name) => typeof name === 'string' && name.length > 0)
      : []
  };
}

export { DEFAULT_PAGE_SIZE, MAX_PAGE, MAX_PAGE_SIZE };
