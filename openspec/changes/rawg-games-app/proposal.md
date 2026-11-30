# Proposal

## Why

Se necesita construir una aplicación web en JavaScript/React que consuma la API pública de videojuegos RAWG para mostrar títulos populares, ofrecer búsqueda y filtrado, y consultar fichas de detalle, garantizando desde el diseño la protección de la `RAWG_API_KEY`, la prevención de XSS en el DOM y la trazabilidad mediante OpenSpec y desarrollo modular por ramas.

## What Changes

- Se introduce una arquitectura **React + Vite + Vercel Serverless Functions (`/api/*`)** para que el navegador nunca acceda directamente a `api.rawg.io` ni conozca `RAWG_API_KEY`.
- Se incorpora un **catálogo de videojuegos populares** con tarjetas modulares (portada, puntuación Metacritic, plataformas) y paginación básica.
- Se añade un **buscador por nombre y filtros por género y plataforma** conectados al proxy serverless con validación de parámetros.
- Se añade una **ficha de detalle de videojuego** con navegación desde el catálogo y sanitización estricta de HTML/URLs externas en el DOM.
- Se integran de forma explícita los **requisitos de seguridad** (gestión de secretos, prevención de XSS, arquitectura proxy vs. frontend puro y auditoría de código/dependencias) en las especificaciones, diseño y tareas.

## Capabilities

### New Capabilities
- `app-security`: Gestión segura de secretos (`.env`, `.gitignore`, `.env.example`), prevención de XSS en el DOM, políticas de arquitectura sin exposición de clave en cliente y auditoría previa a publicación.
- `rawg-api-proxy`: Capa serverless (`/api/*`) que inyecta `RAWG_API_KEY` en servidor, valida parámetros permitidos, soporta paginación y gestiona errores HTTP (`401`, `429`, `5xx`).
- `game-catalog`: Listado inicial de videojuegos populares, tarjetas modulares (portada, Metacritic, plataformas) y paginación básica.
- `game-search-filters`: Búsqueda por nombre y filtrado combinado por género y plataforma.
- `game-detail`: Navegación y vista de detalle de cada videojuego con sanitización estricta de contenido HTML y URLs externas.

### Modified Capabilities
<!-- No existen capacidades previas en openspec/specs/. -->

## Impact

- **Código nuevo (en ramas `feature/*` posteriores):** aplicación frontend en React + Vite (`src/`), funciones serverless en `api/` (`/api/games`, `/api/games/[id]`, `/api/genres`, `/api/platforms`), sanitizador DOM (`dompurify`) y configuración de desarrollo/despliegue (`package.json`, `vite.config.js`, `vercel.json`).
- **APIs externas:** consumo exclusivo desde servidor hacia `https://api.rawg.io/api/...` utilizando `process.env.RAWG_API_KEY`.
- **Operación y despliegue:** despliegue continuo en **Vercel** con `RAWG_API_KEY` configurada como variable de entorno en la nube y verificación posterior en producción.
