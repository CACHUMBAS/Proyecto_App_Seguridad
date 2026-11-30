# Spec Delta: game-detail

## Purpose

Permitir navegar desde cualquier tarjeta del catálogo hacia la ficha de detalle de un videojuego y presentar su información enriquecida aplicando sanitización estricta de HTML y validación de URLs externas en el DOM.

## ADDED Requirements

### Requirement: Navegación a la ficha de detalle y retorno al catálogo
The system SHALL allow opening a game's detail view from its catalog card via client-side routing (`/games/:id` or controlled view state) and returning to the catalog while fetching detail data from `/api/games/[id]`.

#### Scenario: Apertura de ficha de detalle desde una tarjeta
- **WHEN** el usuario hace clic en la tarjeta de un videojuego
- **THEN** la aplicación navega a la vista de detalle, solicita `/api/games/<id>` y muestra información ampliada (título, portada, fecha de lanzamiento, géneros, plataformas, Metacritic, desarrolladores y descripción)

#### Scenario: Error en carga de detalle (404, 401 o 429)
- **WHEN** `/api/games/<id>` devuelve un error HTTP o el juego no existe
- **THEN** la aplicación muestra un mensaje de error claro junto con un botón para volver al catálogo

### Requirement: Sanitización estricta de descripción HTML y URLs externas en la ficha
The system SHALL sanitize RAWG HTML `description` with an allowlist HTML sanitizer (stripping `<script>`, `<iframe>`, `style`, inline event handlers and unsafe attributes) or fall back to safe plain text (`description_raw`), and SHALL render external links (`website`, `metacritic_url`) only if they use `https://` with `rel="noopener noreferrer"`.

#### Scenario: Renderizado seguro de descripción con HTML potencialmente peligroso
- **WHEN** la respuesta de detalle contiene etiquetas peligrosas o atributos `on*` dentro de `description`
- **THEN** el sanitizador elimina el código peligroso antes de renderizar el HTML permitido, evitando cualquier ejecución XSS en el DOM

#### Scenario: Validación de enlace externo al sitio oficial
- **WHEN** `website` tiene un esquema distinto de `https://` (como `javascript:` o `http:` inseguro)
- **THEN** la ficha de detalle omite el enlace o bloquea su navegación en lugar de renderizar un `href` inseguro
