import {
  applyApiSecurityHeaders,
  ensureGetMethod,
  fetchFromRawg,
  normalizeLookupListResponse
} from './_lib/rawgClient.js';

export default async function handler(req, res) {
  if (!ensureGetMethod(req, res)) {
    return;
  }

  const upstream = await fetchFromRawg('/genres', {
    page_size: 40
  });

  if (!upstream.ok) {
    applyApiSecurityHeaders(res);
    res.status(upstream.status).json({ error: upstream.error });
    return;
  }

  applyApiSecurityHeaders(res, 's-maxage=3600, stale-while-revalidate=300');
  res.status(200).json(normalizeLookupListResponse(upstream.data));
}
