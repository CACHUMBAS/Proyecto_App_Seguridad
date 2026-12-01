import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CatalogPage from '../src/pages/CatalogPage.jsx';

function mockProxyFetch({ gamesResponder }) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    if (url === '/api/genres') {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ results: [{ id: 5, slug: 'role-playing-games-rpg', name: 'RPG' }] })
      });
    }
    if (url === '/api/platforms') {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ results: [{ id: 4, slug: 'pc', name: 'PC' }] })
      });
    }
    return gamesResponder(url);
  });
}

describe('SearchFilterBar and CatalogPage filtering', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('filters by search, genre, platform, resets to page 1, and clears filters', async () => {
    const fetchMock = mockProxyFetch({
      gamesResponder: async (url) => {
        if (url.includes('search=zelda')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              page: 1,
              pageSize: 12,
              count: 1,
              totalPages: 1,
              hasNext: false,
              hasPrevious: false,
              results: [{ id: 100, name: 'The Legend of Zelda', metacritic: 97, platforms: ['Nintendo'] }]
            })
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            page: 1,
            pageSize: 12,
            count: 24,
            totalPages: 2,
            hasNext: true,
            hasPrevious: false,
            results: [{ id: 1, name: 'Elden Ring', metacritic: 96, platforms: ['PC'] }]
          })
        };
      }
    });

    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Elden Ring')).toBeInTheDocument();

    const genreSelect = screen.getByLabelText('Género');
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'RPG' })).toBeInTheDocument();
    });
    fireEvent.change(genreSelect, { target: { value: 'role-playing-games-rpg' } });

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([u]) => u.includes('genres=role-playing-games-rpg') && u.includes('page=1'))).toBe(true);
    });

    const platformSelect = screen.getByLabelText('Plataforma');
    fireEvent.change(platformSelect, { target: { value: '4' } });

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([u]) => u.includes('platforms=4') && u.includes('page=1'))).toBe(true);
    });

    const searchInput = screen.getByLabelText('Buscar por nombre');
    fireEvent.change(searchInput, { target: { value: 'zelda' } });
    fireEvent.submit(searchInput.closest('form'));

    expect(await screen.findByText('The Legend of Zelda')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    await waitFor(() => {
      expect(screen.getByText('Elden Ring')).toBeInTheDocument();
    });
    expect(searchInput.value).toBe('');
    expect(genreSelect.value).toBe('');
    expect(platformSelect.value).toBe('');
  });

  it('shows empty state with clear filters option when search yields no games', async () => {
    mockProxyFetch({
      gamesResponder: async (url) => ({
        ok: true,
        status: 200,
        json: async () => ({
          page: 1,
          pageSize: 12,
          count: url.includes('search=inexistente') ? 0 : 1,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
          results: url.includes('search=inexistente')
            ? []
            : [{ id: 1, name: 'Elden Ring', metacritic: 96, platforms: ['PC'] }]
        })
      })
    });

    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Elden Ring')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Buscar por nombre');
    fireEvent.change(searchInput, { target: { value: 'inexistente' } });
    fireEvent.submit(searchInput.closest('form'));

    expect(await screen.findByText(/No se encontraron videojuegos/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Limpiar filtros' }).length).toBeGreaterThanOrEqual(1);
  });
});
