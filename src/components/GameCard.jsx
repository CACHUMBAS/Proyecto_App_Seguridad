import { formatReleaseYear, getMetacriticTier, sanitizeHttpsUrl } from '../utils/sanitize.js';

export default function GameCard({ game, onSelect }) {
  const safeCover = sanitizeHttpsUrl(game.backgroundImage);
  const metacriticTier = getMetacriticTier(game.metacritic);
  const platforms = Array.isArray(game.platforms) ? game.platforms : [];
  const visiblePlatforms = platforms.slice(0, 4);
  const hiddenPlatformsCount = Math.max(0, platforms.length - visiblePlatforms.length);
  const genres = Array.isArray(game.genres) ? game.genres.slice(0, 3) : [];
  const hasDetailAction = typeof onSelect === 'function';

  const handleOpen = () => {
    if (hasDetailAction) {
      onSelect(game.slug || game.id);
    }
  };

  return (
    <article className="game-card">
      <div
        className={`game-card-media ${hasDetailAction ? 'is-clickable' : ''}`}
        onClick={hasDetailAction ? handleOpen : undefined}
      >
        {safeCover ? (
          <img
            src={safeCover}
            alt={`Portada de ${game.name}`}
            className="game-card-img"
            loading="lazy"
          />
        ) : (
          <div className="game-card-placeholder" aria-label="Sin portada disponible">
            <span>Sin portada</span>
          </div>
        )}
        <div className="game-card-scrim" aria-hidden="true" />
        <span
          className={`metacritic-badge metacritic-${metacriticTier}`}
          aria-label={`Puntuación Metacritic: ${game.metacritic ?? 'N/A'}`}
        >
          {game.metacritic ?? 'N/A'}
        </span>
        {typeof game.rating === 'number' && game.rating > 0 && (
          <span className="rating-chip" aria-label={`Valoración ${game.rating.toFixed(1)} de 5`}>
            ★ {game.rating.toFixed(1)}
          </span>
        )}
      </div>

      <div className="game-card-body">
        <div className="game-card-head">
          <h2 className="game-card-title">{game.name}</h2>
          <span className="game-card-year">{formatReleaseYear(game.released)}</span>
        </div>

        <div className="platform-list" aria-label="Plataformas">
          {visiblePlatforms.length > 0 ? (
            <>
              {visiblePlatforms.map((platform) => (
                <span key={platform} className="platform-pill">
                  {platform}
                </span>
              ))}
              {hiddenPlatformsCount > 0 && (
                <span className="platform-pill platform-pill-more">+{hiddenPlatformsCount}</span>
              )}
            </>
          ) : (
            <span className="platform-pill platform-pill-muted">Plataforma N/D</span>
          )}
        </div>

        {genres.length > 0 && (
          <p className="game-card-genres">{genres.join(' · ')}</p>
        )}

        {hasDetailAction && (
          <button type="button" className="btn-card-action" onClick={handleOpen}>
            <span>Ver ficha</span>
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 10h10" />
              <path d="M11 6l4 4-4 4" />
            </svg>
          </button>
        )}
      </div>
    </article>
  );
}
