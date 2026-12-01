# Evaluación de Plataformas de Alojamiento (Hosting)

Comparativa completada conforme a la **Fase 3** del enunciado para decidir el alojamiento de **ProyectoAppSeguridad** (`React + Vite` + Serverless Functions `/api/*`).

| Plataforma | Tipo de alojamiento ideal | ¿Soporta Backend / Serverless para ocultar API Keys? | Plan gratuito (Free Tier) | Cuándo elegirla |
|---|---|---|---|---|
| **GitHub Pages** | Solo sitios estáticos (HTML/CSS/JS o React compilado). | **No.** Todo el código es público en el navegador. | Sí, gratuito para repositorios públicos. | Cuando el proyecto es 100% estático (portfolio, documentación o SPA que consume APIs públicas sin credenciales privadas). **Descartada** aquí porque obligaría a exponer `RAWG_API_KEY` en el navegador. |
| **Vercel** | Frontend moderno (React, Vite, Next.js) + Serverless Functions. | **Sí.** Permite crear `/api/...` y guardar variables de entorno en la nube. | Sí, plan gratuito para proyectos personales/educativos. | Cuando desarrollas una SPA moderna (React/Vite) que necesita endpoints ligeros `/api/*` para proteger claves API sin mantener un servidor completo ni sufrir reposo por inactividad prolongado. **Plataforma elegida.** |
| **Railway** | Backend completo (Node.js, Python, bases de datos) y contenedores. | **Sí.** Ejecuta servidores completos 24/7 con variables de entorno seguras. | Crédito gratuito limitado (trial / hobby). | Cuando necesitas un backend tradicional persistente (Express/Fastify, WebSockets, Docker o colas/BBDD) disponible 24/7 y asumes un límite de crédito gratuito temporal. |
| **Netlify** | Sitios estáticos + Netlify Functions (similar a Vercel). | **Sí.** Variables de entorno y funciones serverless. | Sí, plan gratuito. | Alternativa muy válida cuando usas sitios estáticos con funciones serverless en `/.netlify/functions/*` o formularios integrados; frente a Vercel requeriría adaptar la convención `/api/*` directa de `api/*.js`. |
| **Render** | Webs estáticas, backends (Node/Python) y bases de datos. | **Sí.** Soporta servidores backend reales gratuitos (con reposo tras inactividad). | Sí, plan gratuito para estáticos y servicios web. | Cuando construyes un servidor backend independiente (por ejemplo Express o FastAPI) con base de datos y puedes tolerar un arranque en frío (*cold start*) tras periodos de inactividad. |

## Elección justificada: **Vercel**

1. **Alineación exacta con `design.md`:** La aplicación se diseñó como `React + Vite` con funciones serverless bajo el directorio convencional `api/` (`api/games.js`, `api/games/[id].js`, `api/genres.js`, `api/platforms.js`) y `vercel.json` con cabeceras de seguridad y rewrites SPA.
2. **Protección real de `RAWG_API_KEY`:** En Vercel, `RAWG_API_KEY` se guarda únicamente en *Settings → Environment Variables* y solo es leída en tiempo de ejecución por las funciones serverless `/api/*`. En DevTools (`Network` F12) el navegador únicamente ve peticiones hacia `/api/*` del mismo origen (`connect-src 'self'`).
3. **CI/CD y coste cero estable:** Se conecta directamente con el repositorio de GitHub (`CACHUMBAS/Proyecto_App_Seguridad`) para desplegar cada fusión en `main` sin el agotamiento de crédito de Railway ni el reposo de servicios web gratuitos de Render.
