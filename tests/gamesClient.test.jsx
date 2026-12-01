import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';

describe('Client games service and basic pagination', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('requests /api/games (never api.rawg.io) and paginates results', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/api/genres' || url === '/api/platforms') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ results: [] }) });
      }
      if (url.includes('page=2')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            page: 2,
            pageSize: 12,
            count: 24,
            totalPages: 2,
            hasNext: false,
            hasPrevious: true,
            results: [{ id: 2, name: 'Hades', metacritic: 93, platforms: ['PC'] }]
          })
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          page: 1,
          pageSize: 12,
          count: 24,
          totalPages: 2,
          hasNext: true,
          hasPrevious: false,
          results: [{ id: 1, name: 'The Witcher 3', metacritic: 92, platforms: ['PC'] }]
        })
      });
    });

    render(<App />);

    expect(await screen.findByText('The Witcher 3')).toBeInTheDocument();
    const gameCalls = fetchMock.mock.calls.filter(([u]) => u.startsWith('/api/games'));
    expect(gameCalls.length).toBeGreaterThanOrEqual(1);
    for (const [calledUrl] of fetchMock.mock.calls) {
      expect(calledUrl).toMatch(/^\/api\//);
      expect(calledUrl).not.toContain('api.rawg.io');
      expect(calledUrl).not.toContain('key=');
    }

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await waitFor(() => {
      expect(screen.getByText('Hades')).toBeInTheDocument();
    });
    expect(fetchMock.mock.calls.some(([u]) => u.includes('/api/games?') && u.includes('page=2'))).toBe(true);
  });

  it('displays controlled error message on HTTP 429 rate limit', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/api/genres' || url === '/api/platforms') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ results: [] }) });
      }
      return Promise.resolve({
        ok: false,
        status: 429,
        json: async () => ({
          error: 'Se ha alcanzado el límite de peticiones de RAWG. Inténtalo de nuevo en unos momentos.'
        })
      });
    });

    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Error 429:');
    expect(alert).toHaveTextContent('límite de peticiones');
  });
});
