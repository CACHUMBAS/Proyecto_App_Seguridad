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
        <button type="button" className="btn-secondary" onClick={() => navigate('/')}>
          Volver al catálogo
        </button>
      </div>

      <ErrorBanner error={error} onRetry={() => setReloadNonce((n) => n + 1)} />

      {loading && (
        <section className="status-banner" aria-live="polite">
          <p>Cargando ficha del videojuego...</p>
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
                <h2 className="detail-title">{game.name}</h2>
                <span
                  className={`metacritic-badge metacritic-${metacriticTier}`}
                  aria-label={`Puntuación Metacritic: ${game.metacritic ?? 'N/A'}`}
                >
                  {game.metacritic ?? 'N/A'}
                </span>
              </div>
              <p className="detail-subtitle">
                Lanzamiento: {game.released || 'Fecha N/D'}
                {typeof game.rating === 'number' ? ` · Valoración: ${game.rating.toFixed(1)}/5` : ''}
                {game.playtime ? ` · Duración media: ${game.playtime} h` : ''}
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
                <h3>Clasificación / Publicación</h3>
                <p>
                  {game.esrbRating || 'Sin clasificación'}
                  {game.publishers?.length ? ` · ${game.publishers.join(', ')}` : ''}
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
                    Sitio web oficial
                  </a>
                )}
                {safeMetacriticUrl && (
                  <a
                    href={safeMetacriticUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary detail-ext-link"
                  >
                    Ver en Metacritic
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
