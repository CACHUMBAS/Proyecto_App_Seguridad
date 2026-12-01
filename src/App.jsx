import { useEffect, useState } from 'react';
import { fetchPopularGames } from './services/gamesApi.js';

export default function App() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchPopularGames({ page, signal: controller.signal })
      .then((result) => {
        setData(result);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError({
          status: err.status || 500,
          message: err.message || 'No se pudieron cargar los videojuegos.'
        });
        setLoading(false);
      });

    return () => controller.abort();
  }, [page]);

  const games = data?.results || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <p className="eyebrow">RAWG Proxy Seguro</p>
            <h1>GameVault</h1>
          </div>
          <span className="security-badge">API Key protegida en servidor</span>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <section className="status-banner status-error" role="alert">
            <p>
              <strong>Error {error.status}:</strong> {error.message}
            </p>
            <button type="button" className="btn-secondary" onClick={() => setPage((p) => p)}>
              Reintentar
            </button>
          </section>
        )}

        {loading && (
          <section className="status-banner" aria-live="polite">
            <p>Cargando videojuegos populares...</p>
          </section>
        )}

        {!loading && !error && (
          <>
            <section aria-label="Listado de videojuegos populares">
              <ul className="raw-games-list">
                {games.map((game) => (
                  <li key={game.id} className="raw-game-item">
                    <span className="raw-game-title">{game.name}</span>
                    <span className="raw-game-meta">
                      Metacritic: {game.metacritic ?? 'N/A'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <nav className="pagination" aria-label="Paginación">
              <button
                type="button"
                className="btn-secondary"
                disabled={!data?.hasPrevious || page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <span className="pagination-info">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={!data?.hasNext}
                onClick={() => setPage((p) => p + 1)}
              >
                Siguiente
              </button>
            </nav>
          </>
        )}
      </main>
    </div>
  );
}
