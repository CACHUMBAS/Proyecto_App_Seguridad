# Spec Delta: game-catalog

## Purpose

Mostrar al usuario el catálogo inicial de videojuegos populares obtenidos desde el proxy seguro `/api/games`, mediante tarjetas modulares y paginación básica con manejo claro de estados de carga y error.

## ADDED Requirements

### Requirement: Listado inicial de videojuegos populares con paginación
The system SHALL fetch and display popular games on initial load through `/api/games` with pagination controls allowing navigation between pages while displaying loading, empty, and HTTP error (`401`, `429`, network) states gracefully.

#### Scenario: Carga inicial exitosa del catálogo
- **WHEN** el usuario accede a la pantalla principal de la aplicación
- **THEN** la aplicación solicita `/api/games?page=1` y muestra las tarjetas de videojuegos populares junto con controles de paginación activos según corresponda

#### Scenario: Navegación entre páginas
- **WHEN** el usuario pulsa "Siguiente" o "Anterior" en la paginación
- **THEN** la aplicación solicita la página correspondiente a `/api/games?page=<n>` y actualiza la lista mostrando indicador de carga durante la transición

### Requirement: Tarjetas modulares de videojuego
The system SHALL render each game in a modular card displaying the cover image (validated `https://` URL with safe fallback), game title, Metacritic score (or clear fallback when unavailable), and supported platforms.

#### Scenario: Videojuego con todos los metadatos disponibles
- **WHEN** un juego incluye portada `https://`, puntuación Metacritic y lista de plataformas
- **THEN** la tarjeta muestra la imagen, el título escapado de forma segura, la insignia de Metacritic y los nombres/iconos de plataformas

#### Scenario: Videojuego sin Metacritic o sin imagen
- **WHEN** un juego tiene `metacritic: null` o carece de portada válida `https://`
- **THEN** la tarjeta muestra un indicador neutro (por ejemplo `N/A` o marcador visual seguro) sin romper el diseño ni cargar URLs inseguras
