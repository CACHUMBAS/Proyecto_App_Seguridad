import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import gameDetailHandler from '../api/games/[id].js';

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

describe('api/games/[id] proxy handler', () => {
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

  it('rejects non-GET methods with 405', async () => {
    const res = createMockRes();
    await gameDetailHandler({ method: 'PUT', query: { id: '3498' } }, res);
    expect(res.statusCode).toBe(405);
  });

  it('rejects invalid or path-traversal game ids with 400', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const res1 = createMockRes();
    await gameDetailHandler({ method: 'GET', query: { id: '../users' } }, res1);
    expect(res1.statusCode).toBe(400);

    const res2 = createMockRes();
    await gameDetailHandler({ method: 'GET', query: { id: '' } }, res2);
    expect(res2.statusCode).toBe(400);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 404 or 429 mapped errors from RAWG safely', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 404 });
    const res404 = createMockRes();
    await gameDetailHandler({ method: 'GET', query: { id: 'no-existe' } }, res404);
    expect(res404.statusCode).toBe(404);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 429 });
    const res429 = createMockRes();
    await gameDetailHandler({ method: 'GET', query: { id: '3498' } }, res429);
    expect(res429.statusCode).toBe(429);
  });

  it('normalizes detail response and strips unsafe website URLs', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 41494,
        slug: 'cyberpunk-2077',
        name: 'Cyberpunk 2077',
        released: '2020-12-10',
        background_image: 'https://media.rawg.io/media/cp2077.jpg',
        metacritic: 86,
        rating: 4.1,
        playtime: 24,
        website: 'javascript:alert(1)',
        metacritic_url: 'https://www.metacritic.com/game/cyberpunk-2077/',
        description: '<p>Night City</p><script>alert(1)</script>',
        description_raw: 'Night City',
        platforms: [{ platform: { name: 'PC' } }],
        genres: [{ name: 'RPG' }],
        developers: [{ name: 'CD PROJEKT RED' }],
        publishers: [{ name: 'CD PROJEKT RED' }],
        esrb_rating: { name: 'Mature' }
      })
    });

    const res = createMockRes();
    await gameDetailHandler({ method: 'GET', query: { id: 'cyberpunk-2077' } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe('Cyberpunk 2077');
    expect(res.body.website).toBeNull();
    expect(res.body.metacriticUrl).toBe('https://www.metacritic.com/game/cyberpunk-2077/');
    expect(res.body.developers).toEqual(['CD PROJEKT RED']);
  });
});
