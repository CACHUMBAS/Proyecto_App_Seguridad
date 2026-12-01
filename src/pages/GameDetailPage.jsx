import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { fetchGameDetail } from '../services/gamesApi.js';
import { getMetacriticTier, sanitizeGameHtml, sanitizeHttpsUrl } from '../utils/sanitize.js';

export default function GameDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [reloadNonce, setReloadNonce] = useState(0);
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchGameDetail(id, { signal: controller.signal })
      .then((result) => {
        setGame(result);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError({
          status: err.status || 500,
          message: err.message || 'No se pudo cargar la ficha del videojuego.'
        });
        setLoading(false);
      });

    return () => controller.abort();
  }, [id, reloadNonce]);

  const safeCover = sanitizeHttpsUrl(game?.backgroundImage);
  const safeWebsite = sanitizeHttpsUrl(game?.website);
  const safeMetacriticUrl = sanitizeHttpsUrl(game?.metacriticUrl);
  const safeDescriptionHtml = sanitizeGameHtml(game?.description);
  const metacriticTier = getMetacriticTier(game?.metacritic);

  return (
    <section className="detail-section">
      <div className="detail-nav">
        <button type="button" className="btn-secondary btn-back" onClick={() => navigate('/')}>
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 10H5" />
            <path d="M9 14l-4-4 4-4" />
          </svg>
          <span>Volver al catálogo</span>
        </button>
      </div>

      <ErrorBanner error={error} onRetry={() => setReloadNonce((n) => n + 1)} />

      {loading && (
        <section className="detail-skeleton" aria-live="polite" aria-label="Cargando ficha del videojuego">
          <p className="sr-only">Cargando ficha del videojuego...</p>
          <div className="detail-skeleton-hero shimmer" />
          <div className="detail-skeleton-body">
            <div className="skeleton-line shimmer" />
            <div className="skeleton-line shimmer" />
            <div className="skeleton-line skeleton-short shimmer" />
          </div>
        </section>
      )}

      {!loading && !error && game && (
        <article className="detail-card">
          <div className="detail-hero">
            {safeCover ? (
              <img
                src={safeCover}
                alt={`Portada de ${game.name}`}
                className="detail-hero-img"
              />
            ) : (
              <div className="detail-hero-placeholder">Sin portada disponible</div>
            )}

            <div className="detail-hero-overlay">
              <div className="detail-title-row">
                <div>
                  {game.genres?.length > 0 && (
                    <div className="detail-genre-chips">
                      {game.genres.slice(0, 4).map((genreName) => (
                        <span key={genreName} className="detail-genre-chip">
                          {genreName}
                        </span>
                      ))}
                    </div>
                  )}
                  <h2 className="detail-title">{game.name}</h2>
                </div>
                <span
                  className={`metacritic-badge metacritic-lg metacritic-${metacriticTier}`}
                  aria-label={`Puntuación Metacritic: ${game.metacritic ?? 'N/A'}`}
                >
                  {game.metacritic ?? 'N/A'}
                </span>
              </div>
              <p className="detail-subtitle">
                <span>Lanzamiento: {game.released || 'Fecha N/D'}</span>
                {typeof game.rating === 'number' && <span>★ {game.rating.toFixed(1)}/5</span>}
                {game.playtime ? <span>Duración media: {game.playtime} h</span> : null}
                {game.esrbRating && <span>ESRB: {game.esrbRating}</span>}
              </p>
            </div>
          </div>

          <div className="detail-body">
            <div className="detail-meta-grid">
              <div className="detail-meta-box">
                <h3>Plataformas</h3>
                <p>{game.platforms?.length ? game.platforms.join(', ') : 'No especificadas'}</p>
              </div>
              <div className="detail-meta-box">
                <h3>Géneros</h3>
                <p>{game.genres?.length ? game.genres.join(', ') : 'No especificados'}</p>
              </div>
              <div className="detail-meta-box">
                <h3>Desarrolladores</h3>
                <p>{game.developers?.length ? game.developers.join(', ') : 'No especificados'}</p>
              </div>
              <div className="detail-meta-box">
                <h3>Publicación / Clasificación</h3>
                <p>
                  {game.publishers?.length ? game.publishers.join(', ') : 'Editor N/D'}
                  {game.esrbRating ? ` · ${game.esrbRating}` : ''}
                </p>
              </div>
            </div>

            <div className="detail-description">
              <h3>Descripción</h3>
              {safeDescriptionHtml ? (
                <div
                  className="detail-prose"
                  dangerouslySetInnerHTML={{ __html: safeDescriptionHtml }}
                />
              ) : (
                <p className="detail-prose">
                  {game.descriptionRaw || 'Sin descripción disponible.'}
                </p>
              )}
            </div>

            {(safeWebsite || safeMetacriticUrl) && (
              <div className="detail-links">
                {safeWebsite && (
                  <a
                    href={safeWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary detail-ext-link"
                  >
                    <span>Sitio web oficial</span>
                    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M11 3h6v6" />
                      <path d="M10 10L17 3" />
                      <path d="M17 13v4H3V3h4" />
                    </svg>
                  </a>
                )}
                {safeMetacriticUrl && (
                  <a
                    href={safeMetacriticUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary detail-ext-link"
                  >
                    <span>Ver en Metacritic</span>
                    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M11 3h6v6" />
                      <path d="M10 10L17 3" />
                      <path d="M17 13v4H3V3h4" />
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>
        </article>
      )}
    </section>
  );
}
