import { formatReleaseYear, getMetacriticTier, sanitizeHttpsUrl } from '../utils/sanitize.js';

export default function GameCard({ game, onSelect }) {
  const safeCover = sanitizeHttpsUrl(game.backgroundImage);
  const metacriticTier = getMetacriticTier(game.metacritic);
  const platforms = Array.isArray(game.platforms) ? game.platforms : [];
  const visiblePlatforms = platforms.slice(0, 4);
  const hiddenPlatformsCount = Math.max(0, platforms.length - visiblePlatforms.length);
  const genres = Array.isArray(game.genres) ? game.genres.slice(0, 3) : [];

  const handleOpen = () => {
    if (typeof onSelect === 'function') {
      onSelect(game.slug || game.id);
    }
  };

  return (
    <article className="game-card">
      <div className="game-card-media">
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
        <span
          className={`metacritic-badge metacritic-${metacriticTier}`}
          aria-label={`Puntuación Metacritic: ${game.metacritic ?? 'N/A'}`}
        >
          {game.metacritic ?? 'N/A'}
        </span>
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

        {typeof onSelect === 'function' && (
          <button type="button" className="btn-card-action" onClick={handleOpen}>
            Ver ficha
          </button>
        )}
      </div>
    </article>
  );
}
