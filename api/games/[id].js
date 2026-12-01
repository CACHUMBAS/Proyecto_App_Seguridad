import {
  applyApiSecurityHeaders,
  ensureGetMethod,
  fetchFromRawg,
  normalizeGameDetailResponse,
  parseGameId
} from '../_lib/rawgClient.js';

export default async function handler(req, res) {
  if (!ensureGetMethod(req, res)) {
    return;
  }

  const idResult = parseGameId(req.query?.id);
  if (!idResult.ok) {
    applyApiSecurityHeaders(res);
    res.status(400).json({ error: idResult.error });
    return;
  }

  const upstream = await fetchFromRawg(`/games/${encodeURIComponent(idResult.value)}`);
  if (!upstream.ok) {
    applyApiSecurityHeaders(res);
    res.status(upstream.status).json({ error: upstream.error });
    return;
  }

  applyApiSecurityHeaders(res, 's-maxage=600, stale-while-revalidate=120');
  res.status(200).json(normalizeGameDetailResponse(upstream.data));
}
