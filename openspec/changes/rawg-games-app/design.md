# Design

## Context

Este diseño define la arquitectura técnica de la aplicación web de videojuegos sobre la API de RAWG descrita en [proposal.md](./proposal.md) y especificada en `specs/*/spec.md`. El repositorio ya dispone de `.gitignore` (con bloqueo de `.env` y `.env.*`), `.env.example` vacío (`RAWG_API_KEY=`) y `openspec/` inicializado sobre la rama `main`.

## Goals / Non-Goals

**Goals:**
- Ocultar completamente `RAWG_API_KEY` tanto en el repositorio como en el tráfico de red observable desde el navegador (DevTools `Network` F12).
- Garantizar la prevención de XSS en el DOM al renderizar textos, descripciones HTML y URLs procedentes de RAWG.
- Mantener una arquitectura modular por capacidades para desarrollar e integrar cada módulo en su rama (`feature/api-security`, `feature/game-cards`, `feature/search-filters`, `feature/game-detail`, `chore/deployment`).
- Facilitar pruebas unitarias/integración repetibles en local y despliegue continuo en Vercel sin reposo por inactividad.

**Non-Goals:**
- Autenticación de usuarios finales ni base de datos propia (el catálogo es público y de solo lectura).
- Almacenamiento persistente de favoritos o reseñas en servidor.
- Consumo directo de `https://api.rawg.io` desde el navegador.

---

## Requisitos de Seguridad y Decisiones Técnicas

### 1. Seguridad de arquitectura: Frontend puro vs. Backend/Proxy Serverless

**Análisis del problema en Frontend puro:**
Si una aplicación solo Frontend (HTML/JS o React compilado con Vite) realiza peticiones directas a `https://api.rawg.io/api/games?key=...`, aunque la clave se guarde en `.env` en local, cualquier variable accesible al cliente (`VITE_*` o `REACT_APP_*`) se incrusta en el bundle JavaScript generado y **la `RAWG_API_KEY` viaja en claro en la query string de cada petición HTTP**. Cualquier usuario puede inspeccionar la pestaña **Network (F12)** o el código compilado y copiar la clave para abusar de la cuota o suplantar la cuenta.

**Decisión adoptada (Proxy Serverless `/api/*`):**
Se adopta **React + Vite en frontend + Serverless Functions en `/api/*` (Vercel)** para ocultar `RAWG_API_KEY` en el servidor:

```text
+-----------------------+       +-------------------------------+       +-----------------------+
|  React SPA (Browser)  |       |  Serverless Proxy (/api/*)    |       |     RAWG REST API     |
|                       |       |  (Node / Vercel Functions)    |       |                       |
|  - Sin API Key        | ----> |  - Lee process.env.RAWG_API_KEY | ----> |  api.rawg.io/api/...  |
|  - Sin VITE_RAWG_*    |  GET  |  - Valida metodo y params     | HTTPS |  ?key=<SECRETO>       |
|  - Escapa JSX +       | <---- |  - Limpia links next/previous | <---- |                       |
|    DOMPurify + https: | JSON  |  - Maneja HTTP 401 / 429      | JSON  |  JSON + description   |
+-----------------------+       +-------------------------------+       +-----------------------+
```

- **En producción (Vercel):** Las rutas `api/games.js`, `api/games/[id].js`, `api/genres.js` y `api/platforms.js` leen `process.env.RAWG_API_KEY` configurada en *Settings → Environment Variables* de Vercel.
- **En desarrollo local:** Se implementa un middleware en `vite.config.js` (ejecutado únicamente en el proceso Node de desarrollo, cargando `.env` mediante `dotenv` o el cargador server-side de Vite sin prefijo `VITE_`) que ejecuta exactamente los mismos handlers de `api/`, evitando necesitar un servidor separado y garantizando paridad local/producción.
- **Alternativa descartada:** Backend Node/Express separado en Render/Railway (descartado por introducir latencia de arranque tras reposo en Render Free o consumo de crédito limitado en Railway; se documentará la comparativa completa en `chore/deployment`).

### 2. Gestión de secretos (`.env`, `.gitignore` y `.env.example`)

- `.env` permanece bloqueado por `.gitignore` (`.env` y `.env.*`) y nunca se añade al índice de Git.
- `.env.example` contiene exclusivamente nombres de variables con valor vacío (`RAWG_API_KEY=`).
- Todo el código fuente prohíbe claves escritas "a fuego" (*hardcoded*) y variables de entorno expuestas al cliente (`VITE_*`).
- Antes de cada commit/push en ramas de implementación se verifica ausencia de patrones de clave en archivos rastreados y se auditan dependencias con `npm audit`.

### 3. Prevención de XSS (Inyección de HTML) y validación de DOM

- **Textos simples:** Títulos, puntuaciones, fechas, géneros y plataformas se renderizan mediante interpolación estándar de React (equivalente a `textContent`), prohibiendo `innerHTML` sin sanitizar.
- **Descripciones HTML de RAWG (`description`):** El endpoint `/games/{id}` devuelve HTML enriquecido. Para evitar inyección HTML/XSS:
  1. Se sanitiza `description` mediante **DOMPurify** con una lista blanca estricta de etiquetas (`p`, `br`, `strong`, `b`, `em`, `i`, `ul`, `ol`, `li`, `h3`, `h4`) y atributos (`ALLOWED_ATTR: []`), eliminando `<script>`, `<iframe>`, `<style>`, SVG y atributos de evento (`onerror`, `onload`, `onclick`).
  2. Como respaldo, si no hay HTML válido tras sanitizar, se muestra `description_raw` como texto plano en React.
- **Validación de URLs externas:** Cualquier URL procedente de RAWG (`background_image`, `website`, `metacritic_url`) pasa por un validador (`sanitizeHttpsUrl`) usando `new URL(value)` que acepta únicamente protocolo `https:`. Se rechazan `javascript:`, `data:`, `vbscript:` o URLs malformadas, y todos los enlaces externos añaden `target="_blank" rel="noopener noreferrer"`.
- **Cabeceras de seguridad (`vercel.json`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` y una política `Content-Security-Policy` restrictiva compatible con imágenes `https:` de RAWG (`media.rawg.io`).

### 4. Contrato del Proxy (`/api/*`), paginación y errores HTTP 401/429

Se crea un módulo compartido en servidor (`api/_lib/rawgClient.js`) utilizado por todos los handlers:
- **Lista blanca de rutas:** solo `/api/games`, `/api/games/[id]`, `/api/genres`, `/api/platforms` con método `GET` (rechaza otros métodos con `405`).
- **Validación de parámetros:**
  - `page`: entero positivo (`>= 1`, máximo razonable p. ej. `500`).
  - `page_size`: entero acotado (`1..24`, por defecto `12`).
  - `search`: cadena saneada y acotada (máximo `100` caracteres).
  - `genres` / `platforms`: slugs o IDs numéricos separados por coma validados con regex segura (`^[a-zA-Z0-9,-]+$`).
  - `id` en `/api/games/[id]`: identificador numérico o slug seguro (`^[a-zA-Z0-9-]+$`).
- **Saneamiento de respuesta de paginación:** RAWG devuelve en `next` y `previous` URLs completas con `?key=TU_API_KEY`. El proxy **elimina esas URLs** y devuelve `page`, `pageSize`, `count`, `totalPages`, `hasNext`, `hasPrevious` para no filtrar nunca `RAWG_API_KEY` dentro del JSON devuelto al navegador.
- **Errores HTTP:**
  - `401` desde RAWG → responde HTTP `401` `{ error: "Credenciales de RAWG inválidas o no autorizadas." }`.
  - `429` desde RAWG → responde HTTP `429` `{ error: "Se ha alcanzado el límite de peticiones de RAWG. Inténtalo de nuevo en unos momentos." }`.
  - Error de red/timeout (`AbortController` a 8s) → responde HTTP `504` o `502` controlado.

### 5. Estructura modular de frontend y pruebas

- **Estructura proyectada:**
  - `api/_lib/rawgClient.js`, `api/games.js`, `api/games/[id].js`, `api/genres.js`, `api/platforms.js`
  - `src/services/gamesApi.js` (cliente HTTP que solo invoca `/api/*`)
  - `src/utils/sanitize.js` (`sanitizeGameHtml`, `sanitizeHttpsUrl`)
  - `src/components/GameCard.jsx`, `src/components/SearchFilterBar.jsx`, `src/components/Pagination.jsx`, `src/components/ErrorBanner.jsx`
  - `src/pages/CatalogPage.jsx`, `src/pages/GameDetailPage.jsx`
  - `tests/` (Vitest + Testing Library + pruebas de handlers serverless)

## Risks / Trade-offs

- **Paridad entre dev local (`vite dev`) y producción (Vercel)** → *Mitigación:* El middleware de Vite invoca exactamente los mismos handlers de `api/` pasando `req`/`res` compatibles y variables cargadas solo en Node; se verifica además en producción tras desplegar.
- **Límite de peticiones de la cuenta gratuita de RAWG (429)** → *Mitigación:* `Cache-Control` corto en respuestas públicas (`s-maxage=300, stale-while-revalidate=60` en Vercel Edge para listados/catálogos) y manejo explícito de `429` en UI con botón de reintento.
- **Fuga accidental de `key` en enlaces `next`/`previous` de RAWG** → *Mitigación:* El proxy descarta las URLs crudas `next`/`previous` de RAWG y calcula `hasNext`/`hasPrevious` en servidor, cubierto por pruebas unitarias.
- **Dependencias con vulnerabilidades conocidas** → *Mitigación:* Minimizar dependencias (React, React Router, DOMPurify, Vite, Vitest) y ejecutar `npm audit` antes de cerrar cada módulo.
