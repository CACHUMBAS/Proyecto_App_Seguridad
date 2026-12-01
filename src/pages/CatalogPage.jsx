import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner.jsx';
import GameCard from '../components/GameCard.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchFilterBar from '../components/SearchFilterBar.jsx';
import { fetchGenres, fetchPlatforms, fetchPopularGames } from '../services/gamesApi.js';

const SKELETON_COUNT = 8;

export default function CatalogPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [platform, setPlatform] = useState('');
  const [genres, setGenres] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      fetchGenres({ signal: controller.signal }),
      fetchPlatforms({ signal: controller.signal })
    ]).then(([genresOutcome, platformsOutcome]) => {
      if (genresOutcome.status === 'fulfilled' && Array.isArray(genresOutcome.value?.results)) {
        setGenres(genresOutcome.value.results);
      }
      if (platformsOutcome.status === 'fulfilled' && Array.isArray(platformsOutcome.value?.results)) {
        setPlatforms(platformsOutcome.value.results);
      }
    });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchPopularGames({
      page,
      search,
      genres: genre,
      platforms: platform,
      signal: controller.signal
    })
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
  }, [page, search, genre, platform, reloadNonce]);

  const handleSearchChange = useCallback((nextSearch) => {
    setSearch(nextSearch);
    setPage(1);
  }, []);

  const handleGenreChange = useCallback((nextGenre) => {
    setGenre(nextGenre);
    setPage(1);
  }, []);

  const handlePlatformChange = useCallback((nextPlatform) => {
    setPlatform(nextPlatform);
    setPage(1);
  }, []);

  const handleReset = useCallback(() => {
    setSearch('');
    setGenre('');
    setPlatform('');
    setPage(1);
  }, []);

  const games = data?.results || [];
  const totalPages = data?.totalPages || 1;
  const hasFilters = Boolean(search || genre || platform);
  const activeGenreName = genres.find((g) => g.slug === genre)?.name || genre;
  const activePlatformName = platforms.find((p) => String(p.id) === platform)?.name || platform;

  return (
    <section className="catalog-section">
      <div className="catalog-hero">
        <div className="catalog-hero-copy">
          <h2 className="hero-heading">Explora el catálogo de videojuegos</h2>
          <p className="hero-lead">
            Consulta los lanzamientos más populares, filtra por género o plataforma y abre cada ficha con sanitización DOM y protección de API Key en servidor.
          </p>
        </div>
      </div>

      <SearchFilterBar
        search={search}
        genre={genre}
        platform={platform}
        genres={genres}
        platforms={platforms}
        onSearchChange={handleSearchChange}
        onGenreChange={handleGenreChange}
        onPlatformChange={handlePlatformChange}
        onReset={handleReset}
      />

      <div className="catalog-toolbar">
        <div>
          <h2 className="section-title">
            {hasFilters ? 'Resultados filtrados' : 'Videojuegos populares'}
          </h2>
          {typeof data?.count === 'number' && !loading && !error && (
            <p className="section-subtitle">{data.count.toLocaleString('es-ES')} títulos disponibles</p>
          )}
        </div>

        {hasFilters && (
          <div className="active-filters" aria-label="Filtros activos">
            {search && <span className="active-chip">Búsqueda: {search}</span>}
            {genre && <span className="active-chip">Género: {activeGenreName}</span>}
            {platform && <span className="active-chip">Plataforma: {activePlatformName}</span>}
          </div>
        )}
      </div>

      <ErrorBanner error={error} onRetry={() => setReloadNonce((n) => n + 1)} />

      {loading && (
        <section aria-live="polite" aria-label="Cargando videojuegos">
          <p className="sr-only">Cargando videojuegos...</p>
          <div className="games-grid">
            {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
              <div key={index} className="skeleton-card" aria-hidden="true">
                <div className="skeleton-media shimmer" />
                <div className="skeleton-body">
                  <div className="skeleton-line skeleton-title shimmer" />
                  <div className="skeleton-line skeleton-pills shimmer" />
                  <div className="skeleton-line skeleton-meta shimmer" />
                  <div className="skeleton-line skeleton-btn shimmer" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!loading && !error && games.length === 0 && (
        <section className="status-banner empty-state" aria-live="polite">
          <div>
            <strong>Sin coincidencias</strong>
            <p className="empty-state-text">No se encontraron videojuegos con los criterios seleccionados.</p>
          </div>
          {hasFilters && (
            <button type="button" className="btn-secondary" onClick={handleReset}>
              Limpiar filtros
            </button>
          )}
        </section>
      )}

      {!loading && !error && games.length > 0 && (
        <>
          <div className="games-grid" aria-label="Catálogo de videojuegos">
            {games.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onSelect={(idOrSlug) => navigate(`/games/${encodeURIComponent(idOrSlug)}`)}
              />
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
