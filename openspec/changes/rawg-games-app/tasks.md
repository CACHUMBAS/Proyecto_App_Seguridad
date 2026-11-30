# Tasks

## 1. Seguridad y Proxy Serverless (`feature/api-security`)

- [ ] 1.1 Tarea de Seguridad 1: Verificar `.gitignore` (bloqueando `.env` y `.env.*`) y `.env.example` vacío (`RAWG_API_KEY=`) antes del primer commit con código de API mediante `git check-ignore -v .env` y revisión de diff
- [ ] 1.2 Inicializar proyecto React + Vite (`package.json`, `vite.config.js`, `index.html`, `vercel.json` con cabeceras de seguridad) y verificar que `npm run build` compila sin errores y sin variables `VITE_*` sensibles
- [ ] 1.3 Tarea de Seguridad 2: Implementar el módulo proxy serverless en `api/_lib/rawgClient.js` y `api/games.js` leyendo `process.env.RAWG_API_KEY`, validando parámetros (`page`, `page_size`), eliminando `key` de los enlaces de paginación `next`/`previous` y manejando errores HTTP `401` y `429`
- [ ] 1.4 Configurar middleware proxy de desarrollo en `vite.config.js` para servir `/api/*` en local sin exponer `RAWG_API_KEY` al navegador y verificar con pruebas unitarias/integración (Vitest) las respuestas `200`, `400`, `405`, `401` y `429`
- [ ] 1.5 Crear cliente HTTP frontend (`src/services/gamesApi.js`) y vista base con paginación básica contra `/api/games`, verificando en tests y en local que ninguna petición del cliente apunta a `api.rawg.io` ni contiene la clave
- [ ] 1.6 Tarea de Seguridad 3 (módulo `api-security`): Buscar cadenas sensibles/variables `VITE_*` en archivos rastreados y ejecutar `npm audit` sin hallazgos críticos o altos pendientes antes de abrir PR

## 2. Catálogo y Tarjetas de Videojuegos (`feature/game-cards`)

- [ ] 2.1 Implementar utilidades de sanitización segura de URLs (`sanitizeHttpsUrl`) y formateo seguro en `src/utils/sanitize.js`, verificando con tests unitarios el bloqueo de esquemas `javascript:` y `data:`
- [ ] 2.2 Implementar el componente modular `GameCard` (`src/components/GameCard.jsx`) mostrando portada validada, título escapado por React, puntuación Metacritic (con fallback `N/A`) y plataformas
- [ ] 2.3 Integrar `GameCard` en la cuadrícula responsiva del catálogo (`src/pages/CatalogPage.jsx`) junto con `Pagination` y estados de carga/error, y verificar con tests de componentes (Testing Library) y `npm run build`

## 3. Buscador y Filtros (`feature/search-filters`)

- [ ] 3.1 Exponer endpoints proxy `api/genres.js` y `api/platforms.js` reutilizando `api/_lib/rawgClient.js` con validación de método y manejo de errores `401`/`429`, verificados con tests unitarios
- [ ] 3.2 Ampliar `api/games.js` y `src/services/gamesApi.js` para soportar `search`, `genres` y `platforms` validados y acotados, verificando casos válidos e inválidos en tests
- [ ] 3.3 Implementar `SearchFilterBar` (`src/components/SearchFilterBar.jsx`) con buscador por nombre (debounce y envío), selectores de género y plataforma, botón de limpieza y reinicio a página 1, verificando el flujo completo con tests de componente

## 4. Ficha de Detalle y Sanitización DOM (`feature/game-detail`)

- [ ] 4.1 Implementar endpoint proxy `api/games/[id].js` con validación estricta de `id`/slug y manejo de `404`/`401`/`429`, verificado con tests unitarios
- [ ] 4.2 Añadir sanitización HTML con `dompurify` (`sanitizeGameHtml`) en `src/utils/sanitize.js` con lista blanca estricta de etiquetas y sin atributos peligrosos, verificando en tests la neutralización de `<script>`, `onerror=` y enlaces inseguros
- [ ] 4.3 Implementar `GameDetailPage` (`src/pages/GameDetailPage.jsx`) y enrutado cliente (`/games/:id`) desde `GameCard` con botón de retorno, renderizado seguro de descripción y enlaces `https://` con `rel="noopener noreferrer"`, verificados con tests y `npm run build`

## 5. Evaluación de Plataformas, Despliegue y Memoria (`chore/deployment`)

- [ ] 5.1 Completar la tabla comparativa de plataformas (GitHub Pages, Vercel, Railway, Netlify y Render) incluyendo "Cuándo elegirla" y justificación en documentación del repositorio
- [ ] 5.2 Tarea de Seguridad 3 (auditoría integral previa a producción): Ejecutar auditoría de secretos en el repositorio completo, `npm audit`, suite completa de tests (`npm test`) y compilación (`npm run build`)
- [ ] 5.3 Configurar despliegue continuo en Vercel con `RAWG_API_KEY` en Environment Variables (sin `.env` en Git) y verificar la URL pública de producción comprobando en DevTools Network (F12) que no queda expuesta la API Key
- [ ] 5.4 Redactar la memoria final respondiendo las tres preguntas de decisión del enunciado y verificando que todos los criterios y tareas quedan marcados con `[x]`
