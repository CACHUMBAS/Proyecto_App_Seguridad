# Spec Delta: game-search-filters

## Purpose

Permitir al usuario buscar videojuegos por nombre y filtrar el catálogo por género y plataforma combinando parámetros validados contra el proxy `/api/*` y reiniciando la paginación de forma coherente.

## ADDED Requirements

### Requirement: Buscador por nombre de videojuego
The system SHALL provide a search input that queries `/api/games` with the user's trimmed search term (supporting debounce or explicit submit) and resets pagination to page 1 when the query changes.

#### Scenario: Búsqueda por nombre con resultados
- **WHEN** el usuario introduce un término de búsqueda (por ejemplo `"zelda"`)
- **THEN** la aplicación consulta `/api/games?search=zelda&page=1` y muestra únicamente los resultados coincidentes

#### Scenario: Búsqueda sin resultados
- **WHEN** la búsqueda devuelve cero juegos
- **THEN** la aplicación muestra un estado vacío informativo y permite limpiar los filtros fácilmente

### Requirement: Filtros por género y plataforma
The system SHALL load available genres and platforms via `/api/genres` and `/api/platforms`, allow filtering the catalog by genre and/or platform combined with the search term, and reset pagination to page 1 on filter change.

#### Scenario: Filtrado combinado por género y plataforma
- **WHEN** el usuario selecciona un género y/o una plataforma (con o sin término de búsqueda)
- **THEN** la aplicación consulta `/api/games` enviando los identificadores validados de `genres` y `platforms` y actualiza las tarjetas mostradas

#### Scenario: Limpieza de búsqueda y filtros
- **WHEN** el usuario pulsa "Limpiar filtros"
- **THEN** la aplicación restablece búsqueda, género y plataforma y recarga el listado popular inicial desde la página 1
