# Memoria Final — ProyectoAppSeguridad (GameVault)

## 1. Enlaces y evidencias del proyecto

- **Repositorio GitHub:** https://github.com/CACHUMBAS/Proyecto_App_Seguridad
- **Tablero GitHub Project (Kanban):** https://github.com/users/CACHUMBAS/projects/1
- **Especificaciones OpenSpec:** [openspec/changes/rawg-games-app/](file:///c:/Users/ffran/OneDrive/Datos%20adjuntos/Desktop/ProyectoAppSeguridad/openspec/changes/rawg-games-app/proposal.md)
- **Comparativa de plataformas:** [docs/platform-comparison.md](./docs/platform-comparison.md)
- **URL pública en producción:** https://appseguridad.vercel.app
- **Proyecto en Vercel:** `appseguridad` (equipo `cachumbas1`, variable secreta `RAWG_API_KEY` en *Production* y *Preview*).

---

## 2. Historial modular por ramas y Pull Requests

1. `chore/project-setup` (PR #8): configuración segura de `.gitignore`, `.env.example` vacío (`RAWG_API_KEY=`), clave movida a `.env` local no versionado y base inicial de `openspec/`.
2. `docs/project-proposal` (PR #9): creación y validación de `proposal.md`, 5 `spec.md`, `design.md` y `tasks.md` en `openspec/changes/rawg-games-app/` con requisitos de seguridad integrados.
3. `feature/api-security` (PR #10): inicialización React + Vite, `vercel.json` con cabeceras CSP, proxy serverless `api/games.js` + `api/_lib/rawgClient.js`, middleware dev local, manejo de `401`/`429` y paginación básica sin filtrar `?key=...`.
4. `feature/game-cards` (PR #11): `src/utils/sanitize.js` (`sanitizeHttpsUrl`), tarjetas modulares `GameCard` (portada validada, título escapado, Metacritic y plataformas) y `CatalogPage`.
5. `feature/search-filters` (PR #12): endpoints `api/genres.js` y `api/platforms.js`, validación estricta de `search`, `genres` y `platforms` en `api/games.js`, y barra `SearchFilterBar`.
6. `feature/game-detail` (PR #13): endpoint `api/games/[id].js`, sanitización HTML estricta con `DOMPurify` (`sanitizeGameHtml`), vista `GameDetailPage` y enrutado `/games/:id`.
7. `chore/deployment`: evaluación de hosting, auditoría integral y configuración/verificación de despliegue en Vercel.

---

## 3. Informe breve de decisión

### ¿Qué plataforma elegiste (GitHub Pages, Vercel, Railway, Netlify o Render) y por qué descartaste las otras?

Se eligió **Vercel** porque encaja de forma nativa con nuestra arquitectura **React + Vite + Serverless Functions (`/api/*.js`)**, permite guardar `RAWG_API_KEY` de forma segura en variables de entorno del servidor sin mantener infraestructura permanente y ofrece despliegue continuo gratuito desde `main`.

- **GitHub Pages (descartada):** solo sirve contenido estático; cualquier petición a RAWG tendría que salir del navegador exponiendo `RAWG_API_KEY` en el código compilado y en DevTools.
- **Railway (descartada):** está orientada a servidores/contenedores completos con crédito gratuito limitado (trial/hobby), innecesario cuando unas funciones serverless `/api/*` resuelven el proxy con menor sobrecarga.
- **Render (descartada):** su plan gratuito para servicios web entra en reposo tras inactividad (*cold start*), empeorando la experiencia del usuario al abrir la aplicación.
- **Netlify (descartada):** ofrece una capacidad equivalente con Netlify Functions, pero requiere adaptar la estructura y rutas a `/.netlify/functions/*` o redirecciones específicas, mientras que Vercel soporta directamente `api/*.js` y las cabeceras/rewrites definidos en `vercel.json`.

### ¿Cómo protegiste la `API_KEY` de RAWG en tu repositorio y qué ocurre con ella en producción al inspeccionar el navegador con F12?

1. **En el repositorio:** `.gitignore` bloquea `.env` y `.env.*` manteniendo únicamente la plantilla vacía `.env.example` (`RAWG_API_KEY=`). Durante la fase inicial se detectó la clave colocada por error en `.env.example` antes del primer commit de código y se trasladó a `.env` local (verificando con `git check-ignore -v .env`), usando siempre `git add` explícito y sin variables `VITE_*` sensibles.
2. **En desarrollo y producción:** `RAWG_API_KEY` se lee exclusivamente en el servidor mediante `process.env.RAWG_API_KEY` dentro de `api/_lib/rawgClient.js` (y en el panel *Environment Variables* de Vercel en producción). Además, el proxy elimina las URLs `next`/`previous` crudas de RAWG que contienen `?key=...`.
3. **Al inspeccionar con F12 (`Network`):** el navegador únicamente observa peticiones al mismo origen (`/api/games`, `/api/genres`, `/api/platforms`, `/api/games/:id`), reforzado por `Content-Security-Policy: connect-src 'self'`. Verificado en producción (`https://appseguridad.vercel.app`):
   - `GET /` y `GET /games/grand-theft-auto-v` devolvieron HTTP `200` con cabeceras `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Content-Security-Policy`.
   - El bundle JS servido (`/assets/index-lW0mhe53.js`) y las respuestas de `/api/games`, `/api/genres`, `/api/platforms` y `/api/games/grand-theft-auto-v` no contienen ni `RAWG_API_KEY` ni `api.rawg.io`.

### ¿Qué vulnerabilidad o fallo de seguridad evitaste gracias a incluir la seguridad dentro de los artefactos de OpenSpec antes de programar?

Integrar el bloque obligatorio de seguridad en `spec.md`, `design.md` y `tasks.md` antes de escribir código evitó principalmente **tres fallos críticos**:

1. **Exposición pública de `RAWG_API_KEY` (en repositorio y en cliente):** al exigir `.gitignore` + `.env.example` vacío antes del primer commit de API y analizar el límite de Frontend puro vs. Proxy en `design.md`, se detectó a tiempo la clave presente en `.env.example` y se diseñó desde el primer módulo el proxy serverless `/api/*` en lugar de usar `VITE_RAWG_API_KEY` en React.
2. **Inyección HTML / XSS almacenado o reflejado desde API externa:** al prohibir `innerHTML` sin sanitizar en `spec.md` y definir `DOMPurify` con lista blanca estricta + validación `https://` en `design.md`, se evitó renderizar directamente el HTML crudo de `description` o URLs `javascript:` procedentes de RAWG en `GameDetailPage` y `GameCard`.
3. **Fuga indirecta de credenciales y vulnerabilidades en dependencias:** el diseño del proxy contempló limpiar los enlaces de paginación `next`/`previous` de RAWG (que incluían `?key=...`), validar parámetros contra relay abierto/path traversal (`400`/`405`) y auditar dependencias (`npm audit`), detectando y resolviendo antes del primer merge dos vulnerabilidades críticas en `tinypool`/`vitest`.
