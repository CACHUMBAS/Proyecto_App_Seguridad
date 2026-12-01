import {
  applyApiSecurityHeaders,
  DEFAULT_PAGE_SIZE,
  ensureGetMethod,
  fetchFromRawg,
  MAX_PAGE,
  MAX_PAGE_SIZE,
  normalizeGamesListResponse,
  parseBoundedInt,
  parseFilterList,
  parseOrdering,
  parseSearchTerm
} from './_lib/rawgClient.js';

export default async function handler(req, res) {
  if (!ensureGetMethod(req, res)) {
    return;
  }

  const query = req.query || {};
  const pageResult = parseBoundedInt(query.page, 1, { min: 1, max: MAX_PAGE, name: 'page' });
  if (!pageResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: pageResult.error });
    return;
  }

  const pageSizeResult = parseBoundedInt(query.page_size, DEFAULT_PAGE_SIZE, {
    min: 1,
    max: MAX_PAGE_SIZE,
    name: 'page_size'
  });
  if (!pageSizeResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: pageSizeResult.error });
    return;
  }

  const orderingResult = parseOrdering(query.ordering);
  if (!orderingResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: orderingResult.error });
    return;
  }

  const searchResult = parseSearchTerm(query.search);
  if (!searchResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: searchResult.error });
    return;
  }

  const genresResult = parseFilterList(query.genres, 'genres', { numericOnly: false });
  if (!genresResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: genresResult.error });
    return;
  }

  const platformsResult = parseFilterList(query.platforms, 'platforms', { numericOnly: true });
  if (!platformsResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: platformsResult.error });
    return;
  }

  const upstream = await fetchFromRawg('/games', {
    page: pageResult.value,
    page_size: pageSizeResult.value,
    ordering: orderingResult.value,
    search: searchResult.value || undefined,
    genres: genresResult.value || undefined,
    platforms: platformsResult.value || undefined
  });

  if (!upstream.ok) {
    applyApiSecurityHeaders(res);
    res.status(upstream.status).json({ error: upstream.error });
    return;
  }

  applyApiSecurityHeaders(res, 's-maxage=300, stale-while-revalidate=60');
  res.status(200).json(
    normalizeGamesListResponse(upstream.data, {
      page: pageResult.value,
      pageSize: pageSizeResult.value
    })
  );
}
