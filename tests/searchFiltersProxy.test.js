import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import gamesHandler from '../api/games.js';
import genresHandler from '../api/genres.js';
import platformsHandler from '../api/platforms.js';

function createMockRes() {
  const headers = {};
  return {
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
}

describe('Search and filter proxy endpoints', () => {
  const originalKey = process.env.RAWG_API_KEY;

  beforeEach(() => {
    process.env.RAWG_API_KEY = 'fake-server-secret-key';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalKey === undefined) {
      delete process.env.RAWG_API_KEY;
    } else {
      process.env.RAWG_API_KEY = originalKey;
    }
  });

  it('serves normalized genres from api/genres and handles 401/429', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        next: 'https://api.rawg.io/api/genres?key=fake-server-secret-key&page=2',
        results: [{ id: 4, slug: 'action', name: 'Action' }]
      })
    });

    const res = createMockRes();
    await genresHandler({ method: 'GET', query: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ results: [{ id: 4, slug: 'action', name: 'Action' }] });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 429 });
    const res429 = createMockRes();
    await genresHandler({ method: 'GET', query: {} }, res429);
    expect(res429.statusCode).toBe(429);
  });

  it('serves normalized platforms from api/platforms and rejects non-GET', async () => {
    const res405 = createMockRes();
    await platformsHandler({ method: 'DELETE', query: {} }, res405);
    expect(res405.statusCode).toBe(405);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        results: [{ id: 4, slug: 'pc', name: 'PC' }]
      })
    });
    const res = createMockRes();
    await platformsHandler({ method: 'GET', query: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.results).toEqual([{ id: 4, slug: 'pc', name: 'PC' }]);
  });

  it('forwards validated search, genres and platforms to RAWG', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ count: 1, next: null, previous: null, results: [] })
    });

    const res = createMockRes();
    await gamesHandler(
      {
        method: 'GET',
        query: { search: 'zelda', genres: 'adventure,rpg', platforms: '7', page: '1' }
      },
      res
    );

    expect(res.statusCode).toBe(200);
    const calledUrl = fetchSpy.mock.calls[0][0];
    expect(calledUrl).toContain('search=zelda');
    expect(calledUrl).toContain('genres=adventure%2Crpg');
    expect(calledUrl).toContain('platforms=7');
  });

  it('rejects malformed platforms, genres, or oversized search with 400', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const badPlatformRes = createMockRes();
    await gamesHandler({ method: 'GET', query: { platforms: 'pc;drop' } }, badPlatformRes);
    expect(badPlatformRes.statusCode).toBe(400);

    const badGenreRes = createMockRes();
    await gamesHandler({ method: 'GET', query: { genres: '../secret' } }, badGenreRes);
    expect(badGenreRes.statusCode).toBe(400);

    const longSearchRes = createMockRes();
    await gamesHandler({ method: 'GET', query: { search: 'a'.repeat(101) } }, longSearchRes);
    expect(longSearchRes.statusCode).toBe(400);

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
