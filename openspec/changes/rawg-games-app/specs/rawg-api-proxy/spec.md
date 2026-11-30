# Spec Delta: rawg-api-proxy

## Purpose

Proveer una capa proxy serverless (`/api/*`) que centralice las peticiones hacia la API de RAWG inyectando `RAWG_API_KEY` en el servidor, validando parámetros de consulta, aplicando paginación básica y traduciendo errores HTTP externos (`401`, `429`, `5xx`) a respuestas controladas sin filtrar información sensible.

## ADDED Requirements

### Requirement: Proxy serverless autenticado en servidor
The system SHALL expose read-only HTTP GET endpoints (`/api/games`, `/api/games/[id]`, `/api/genres`, `/api/platforms`) that read `process.env.RAWG_API_KEY` on the server and forward only allowlisted query parameters to `https://api.rawg.io/api/...`.

#### Scenario: Petición válida al catálogo de videojuegos
- **WHEN** el cliente solicita `GET /api/games?page=1` y `RAWG_API_KEY` está configurada en el servidor
- **THEN** el proxy consulta a RAWG añadiendo la clave en el servidor, devuelve estado `200` con la lista normalizada y metadatos de paginación sin incluir la clave en el cuerpo ni en las cabeceras de respuesta

#### Scenario: Clave ausente en el servidor
- **WHEN** `RAWG_API_KEY` no está definida o está vacía en el entorno del servidor
- **THEN** el proxy responde con error controlado (`500` o `503`) indicando fallo de configuración sin exponer variables de entorno ni trazas internas

### Requirement: Validación estricta de parámetros y prevención de SSRF / relay abierto
The system SHALL allowlist and validate incoming query and path parameters (`page`, `page_size`, `search`, `genres`, `platforms`, `ordering`, `id`) and SHALL reject invalid methods (non-GET) or malformed identifiers before contacting RAWG.

#### Scenario: Identificador o parámetro inválido
- **WHEN** un cliente envía un método distinto de `GET` o un identificador/parámetro fuera del formato permitido (por ejemplo, caracteres de ruta o valores no numéricos para `page` o `id`)
- **THEN** el proxy rechaza la solicitud con `400` o `405` sin reenviarla a RAWG

### Requirement: Manejo controlado de errores HTTP 401 y 429 de RAWG
The system SHALL handle upstream `401 Unauthorized` (invalid/expired API key) and `429 Too Many Requests` (rate limit exceeded) responses from RAWG and return structured, user-safe JSON error payloads with corresponding HTTP status codes.

#### Scenario: Error 401 desde RAWG
- **WHEN** la API de RAWG responde con HTTP `401`
- **THEN** el proxy devuelve HTTP `401` (o `502` controlado) con un mensaje seguro indicando problema de autenticación con el proveedor, sin revelar la clave ni la URL firmada

#### Scenario: Error 429 por límite de peticiones desde RAWG
- **WHEN** la API de RAWG responde con HTTP `429`
- **THEN** el proxy devuelve HTTP `429` con mensaje claro de límite de peticiones alcanzado para que la interfaz informe al usuario sin colapsar

### Requirement: Paginación básica de resultados
The system SHALL forward validated `page` and bounded `page_size` parameters to RAWG and expose total count and navigation flags (`next`, `previous`, `page`, `totalPages`) in the proxy JSON response without exposing upstream API keys in pagination URLs.

#### Scenario: Cambio de página sin filtrar la API Key en URLs `next`/`previous`
- **WHEN** RAWG devuelve enlaces `next` o `previous` que incluyen `?key=...`
- **THEN** el proxy elimina o reemplaza dichos enlaces por indicadores booleanos o rutas relativas `/api/games?page=...` libres de `key`
