import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import gamesHandler from '../api/games.js';
import {
  fetchFromRawg,
  normalizeGamesListResponse,
  parseBoundedInt,
  toSafeHttpsUrl
} from '../api/_lib/rawgClient.js';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
  return res;
}

describe('rawgClient security and validation', () => {
  const originalKey = process.env.RAWG_API_KEY;

  beforeEach(() => {
    process.env.RAWG_API_KEY = 'fake-server-secret-key-for-tests';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalKey === undefined) {
      delete process.env.RAWG_API_KEY;
    } else {
      process.env.RAWG_API_KEY = originalKey;
    }
  });

  it('accepts only https URLs in toSafeHttpsUrl', () => {
    expect(toSafeHttpsUrl('https://media.rawg.io/media/cover.jpg')).toBe(
      'https://media.rawg.io/media/cover.jpg'
    );
    expect(toSafeHttpsUrl('http://media.rawg.io/media/cover.jpg')).toBeNull();
    expect(toSafeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('rejects invalid bounded integers', () => {
    expect(parseBoundedInt('abc', 1, { name: 'page' }).ok).toBe(false);
    expect(parseBoundedInt('0', 1, { min: 1, max: 10, name: 'page' }).ok).toBe(false);
    expect(parseBoundedInt('11', 1, { min: 1, max: 10, name: 'page' }).ok).toBe(false);
    expect(parseBoundedInt('2', 1, { min: 1, max: 10, name: 'page' })).toEqual({ ok: true, value: 2 });
  });

  it('strips RAWG next/previous URLs so API key never leaks in JSON payload', () => {
    const normalized = normalizeGamesListResponse(
      {
        count: 24,
        next: 'https://api.rawg.io/api/games?key=SECRET123&page=2',
        previous: null,
        results: [
          {
            id: 10,
            slug: 'elden-ring',
            name: 'Elden Ring',
            released: '2022-02-25',
            background_image: 'https://media.rawg.io/media/elden.jpg',
            metacritic: 96,
            rating: 4.5,
            parent_platforms: [{ platform: { name: 'PC' } }],
            genres: [{ name: 'RPG' }]
          }
        ]
      },
      { page: 1, pageSize: 12 }
    );

    const serialized = JSON.stringify(normalized);
    expect(serialized).not.toContain('SECRET123');
    expect(serialized).not.toContain('api.rawg.io');
    expect(normalized.hasNext).toBe(true);
    expect(normalized.hasPrevious).toBe(false);
    expect(normalized.totalPages).toBe(2);
    expect(normalized.results[0].backgroundImage).toBe('https://media.rawg.io/media/elden.jpg');
  });

  it('returns 500 without leaking env when RAWG_API_KEY is missing', async () => {
    const result = await fetchFromRawg('/games', { page: 1 }, { apiKey: '' });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(500);
    expect(result.error).toContain('RAWG_API_KEY');
  });

  it('maps RAWG 401 and 429 HTTP errors safely', async () => {
    const fetch401 = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    const res401 = await fetchFromRawg('/games', {}, { fetchImpl: fetch401, apiKey: 'secret-val' });
    expect(res401).toEqual({
      ok: false,
      status: 401,
      error: 'Credenciales de RAWG inválidas o no autorizadas.'
    });

    const fetch429 = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const res429 = await fetchFromRawg('/games', {}, { fetchImpl: fetch429, apiKey: 'secret-val' });
    expect(res429.status).toBe(429);
    expect(res429.error).not.toContain('secret-val');
  });

  it('rejects non-GET methods with 405 in api/games handler', async () => {
    const req = { method: 'POST', query: {} };
    const res = createMockRes();
    await gamesHandler(req, res);
    expect(res.statusCode).toBe(405);
    expect(res.headers.allow).toBe('GET');
  });

  it('rejects invalid page query param with 400 before calling RAWG', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const req = { method: 'GET', query: { page: '../etc/passwd' } };
    const res = createMockRes();
    await gamesHandler(req, res);
    expect(res.statusCode).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 200 and normalized payload without secret key in api/games handler', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        count: 24,
        next: 'https://api.rawg.io/api/games?key=fake-server-secret-key-for-tests&page=2',
        previous: null,
        results: [
          {
            id: 3498,
            slug: 'grand-theft-auto-v',
            name: 'Grand Theft Auto V',
            background_image: 'https://media.rawg.io/media/gta5.jpg',
            metacritic: 92,
            parent_platforms: [{ platform: { name: 'PC' } }]
          }
        ]
      })
    });

    const req = { method: 'GET', query: { page: '1', page_size: '12' } };
    const res = createMockRes();
    await gamesHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(JSON.stringify(res.body)).not.toContain('fake-server-secret-key-for-tests');
    expect(res.body.hasNext).toBe(true);
    expect(res.body.results[0].name).toBe('Grand Theft Auto V');
  });
});
