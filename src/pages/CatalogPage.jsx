import { useEffect, useState } from 'react';
import ErrorBanner from '../components/ErrorBanner.jsx';
import GameCard from '../components/GameCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { fetchPopularGames } from '../services/gamesApi.js';

export default function CatalogPage() {
  const [page, setPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);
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
  }, [page, reloadNonce]);

  const games = data?.results || [];
  const totalPages = data?.totalPages || 1;

  return (
    <section className="catalog-section">
      <div className="catalog-toolbar">
        <div>
          <h2 className="section-title">Videojuegos populares</h2>
          {typeof data?.count === 'number' && !loading && !error && (
            <p className="section-subtitle">{data.count.toLocaleString('es-ES')} títulos disponibles</p>
          )}
        </div>
      </div>

      <ErrorBanner error={error} onRetry={() => setReloadNonce((n) => n + 1)} />

      {loading && (
        <section className="status-banner" aria-live="polite">
          <p>Cargando videojuegos populares...</p>
        </section>
      )}

      {!loading && !error && games.length === 0 && (
        <section className="status-banner" aria-live="polite">
          <p>No se encontraron videojuegos para mostrar.</p>
        </section>
      )}

      {!loading && !error && games.length > 0 && (
        <>
          <div className="games-grid" aria-label="Catálogo de videojuegos">
            {games.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            hasPrevious={Boolean(data?.hasPrevious)}
            hasNext={Boolean(data?.hasNext)}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
}
