import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App.jsx';

describe('GameDetailPage navigation and DOM sanitization', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('navigates from catalog card to detail view, sanitizes HTML and blocks unsafe links', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/api/genres' || url === '/api/platforms') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ results: [] }) });
      }
      if (url === '/api/games/elden-ring') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: 326243,
            slug: 'elden-ring',
            name: 'Elden Ring',
            released: '2022-02-25',
            backgroundImage: 'https://media.rawg.io/media/elden.jpg',
            metacritic: 96,
            rating: 4.6,
            playtime: 60,
            esrbRating: 'Mature',
            website: 'javascript:alert(9)',
            metacriticUrl: 'https://www.metacritic.com/game/elden-ring/',
            description: '<p>Aventura en las Tierras Intermedias.</p><script>alert("xss")</script><img src="x" onerror="alert(1)" />',
            descriptionRaw: 'Aventura en las Tierras Intermedias.',
            platforms: ['PC', 'PlayStation 5'],
            genres: ['Action', 'RPG'],
            developers: ['FromSoftware'],
            publishers: ['Bandai Namco']
          })
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          page: 1,
          pageSize: 12,
          count: 1,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
          results: [
            {
              id: 326243,
              slug: 'elden-ring',
              name: 'Elden Ring',
              released: '2022-02-25',
              backgroundImage: 'https://media.rawg.io/media/elden.jpg',
              metacritic: 96,
              platforms: ['PC'],
              genres: ['RPG']
            }
          ]
        })
      });
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>
    );

    const detailButton = await screen.findByRole('button', { name: 'Ver ficha' });
    fireEvent.click(detailButton);

    expect(await screen.findByText('Aventura en las Tierras Intermedias.')).toBeInTheDocument();
    expect(screen.getByText('FromSoftware')).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Sitio web oficial' })).toBeNull();

    const metacriticLink = screen.getByRole('link', { name: 'Ver en Metacritic' });
    expect(metacriticLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(metacriticLink).toHaveAttribute('href', 'https://www.metacritic.com/game/elden-ring/');

    fireEvent.click(screen.getByRole('button', { name: 'Volver al catálogo' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Videojuegos populares' })).toBeInTheDocument();
    });
  });

  it('shows error banner and allows returning to catalog on 404 detail', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/api/genres' || url === '/api/platforms') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ results: [] }) });
      }
      if (url === '/api/games/unknown-game') {
        return Promise.resolve({
          ok: false,
          status: 404,
          json: async () => ({ error: 'El recurso solicitado no existe en RAWG.' })
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          page: 1,
          pageSize: 12,
          count: 0,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
          results: []
        })
      });
    });

    render(
      <MemoryRouter initialEntries={['/games/unknown-game']}>
        <AppRoutes />
      </MemoryRouter>
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Error 404:');
    expect(screen.getByRole('button', { name: 'Volver al catálogo' })).toBeInTheDocument();
  });
});
