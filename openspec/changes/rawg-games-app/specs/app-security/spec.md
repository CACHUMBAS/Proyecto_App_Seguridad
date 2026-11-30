# Spec Delta: app-security

## Purpose

Garantizar la seguridad transversal de la aplicación y del repositorio frente a fuga de credenciales, exposición de la API Key en el navegador, inyección HTML/XSS desde datos externos de RAWG y vulnerabilidades en dependencias.

## ADDED Requirements

### Requirement: Gestión de secretos (.env, .gitignore y .env.example)
The system SHALL store `RAWG_API_KEY` exclusively in server-side environment variables (`.env` in local development and platform environment settings in production), SHALL block `.env` and `.env.*` in `.gitignore`, SHALL provide `.env.example` with empty variable values only, and SHALL NEVER hardcode or expose `RAWG_API_KEY` in source code, git history, or client-exposed `VITE_*` variables.

#### Scenario: Verificación de secretos fuera del repositorio
- **WHEN** se inspeccionan los archivos versionados y el historial pendiente de commit
- **THEN** `.env` aparece ignorado por `.gitignore`, `.env.example` contiene únicamente `RAWG_API_KEY=` vacío y no existe ninguna clave real ni variable `VITE_*` con credenciales en el código fuente

### Requirement: Prevención de XSS (Inyección de HTML) en el DOM
The system SHALL render external text fields (titles, genres, platforms, ratings) using React safe text rendering or `textContent`, SHALL prohibit raw `innerHTML` or unsanitized `dangerouslySetInnerHTML`, and SHALL strictly sanitize any formatted external HTML (such as game `description`) and validate external URLs (`https://` only) before rendering in the DOM.

#### Scenario: Bloqueo de etiquetas y scripts maliciosos en datos externos
- **WHEN** una respuesta simulada o externa de RAWG contiene `<script>`, manejadores `onerror=`/`onclick=`, o enlaces `javascript:` en el detalle o tarjetas de un juego
- **THEN** el renderizado neutraliza o elimina los vectores ejecutables y bloquea URLs no `https://`, impidiendo la ejecución de código arbitrario en el navegador

### Requirement: Seguridad de arquitectura (Backend/Proxy Serverless frente a Frontend puro)
The system SHALL route all RAWG API requests through a server-side proxy/serverless layer (`/api/*`) instead of direct browser-to-RAWG requests, ensuring that inspecting network traffic in browser DevTools (F12) never reveals `RAWG_API_KEY` or direct `api.rawg.io` calls containing the `key` query parameter.

#### Scenario: Inspección de red en navegador (DevTools F12)
- **WHEN** el usuario navega por el catálogo, ejecuta búsquedas o abre una ficha de detalle
- **THEN** las peticiones del navegador se dirigen exclusivamente a `/api/*` sin cabeceras ni parámetros que contengan `RAWG_API_KEY`

### Requirement: Auditoría de código y dependencias previa al despliegue
The system SHALL undergo dependency vulnerability review (`npm audit`) and secret-pattern scanning across tracked files before merging security-sensitive changes and prior to production deployment.

#### Scenario: Auditoría sin hallazgos críticos ni secretos expuestos
- **WHEN** se ejecuta la auditoría de dependencias y la búsqueda de cadenas sensibles antes de subir o fusionar cambios
- **THEN** no existen secretos reales en archivos rastreados y los hallazgos críticos o altos de dependencias quedan resueltos o mitigados
