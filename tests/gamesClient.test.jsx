import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';

describe('Client games service and basic pagination', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('requests /api/games (never api.rawg.io) and paginates results', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          page: 1,
          pageSize: 12,
          count: 24,
          totalPages: 2,
          hasNext: true,
          hasPrevious: false,
          results: [{ id: 1, name: 'The Witcher 3', metacritic: 92 }]
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          page: 2,
          pageSize: 12,
          count: 24,
          totalPages: 2,
          hasNext: false,
          hasPrevious: true,
          results: [{ id: 2, name: 'Hades', metacritic: 93 }]
        })
      });

    render(<App />);

    expect(await screen.findByText('The Witcher 3')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toMatch(/^\/api\/games\?/);
    expect(fetchMock.mock.calls[0][0]).not.toContain('api.rawg.io');
    expect(fetchMock.mock.calls[0][0]).not.toContain('key=');

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await waitFor(() => {
      expect(screen.getByText('Hades')).toBeInTheDocument();
    });
    expect(fetchMock.mock.calls[1][0]).toContain('page=2');
  });

  it('displays controlled error message on HTTP 429 rate limit', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({
        error: 'Se ha alcanzado el límite de peticiones de RAWG. Inténtalo de nuevo en unos momentos.'
      })
    });

    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Error 429:');
    expect(alert).toHaveTextContent('límite de peticiones');
  });
});
