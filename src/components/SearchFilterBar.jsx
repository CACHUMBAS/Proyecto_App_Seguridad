import { useEffect, useState } from 'react';

export default function SearchFilterBar({
  search,
  genre,
  platform,
  genres = [],
  platforms = [],
  onSearchChange,
  onGenreChange,
  onPlatformChange,
  onReset
}) {
  const [inputValue, setInputValue] = useState(search);

  useEffect(() => {
    setInputValue(search);
  }, [search]);

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed === search) return undefined;

    const timer = setTimeout(() => {
      onSearchChange(trimmed);
    }, 350);

    return () => clearTimeout(timer);
  }, [inputValue, search, onSearchChange]);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearchChange(inputValue.trim());
  };

  const hasActiveFilters = Boolean(search || genre || platform || inputValue.trim());

  return (
    <form className="search-filter-bar" onSubmit={handleSubmit} aria-label="Buscar y filtrar videojuegos">
      <div className="filter-field filter-field-search">
        <label htmlFor="game-search-input" className="filter-label">
          Buscar por nombre
        </label>
        <div className="search-input-group">
          <input
            id="game-search-input"
            type="search"
            className="filter-input"
            placeholder="Ej. Elden Ring, Hades, Zelda..."
            maxLength={100}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            Buscar
          </button>
        </div>
      </div>

      <div className="filter-field">
        <label htmlFor="genre-select" className="filter-label">
          Género
        </label>
        <select
          id="genre-select"
          className="filter-select"
          value={genre}
          onChange={(e) => onGenreChange(e.target.value)}
        >
          <option value="">Todos los géneros</option>
          {genres.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="platform-select" className="filter-label">
          Plataforma
        </label>
        <select
          id="platform-select"
          className="filter-select"
          value={platform}
          onChange={(e) => onPlatformChange(e.target.value)}
        >
          <option value="">Todas las plataformas</option>
          {platforms.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <div className="filter-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setInputValue('');
              onReset();
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </form>
  );
}
