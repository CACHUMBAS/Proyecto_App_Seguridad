import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function createVercelCompatibleRes(nodeRes) {
  let statusCode = 200;
  return {
    status(code) {
      statusCode = code;
      return this;
    },
    setHeader(name, value) {
      nodeRes.setHeader(name, value);
      return this;
    },
    json(payload) {
      if (!nodeRes.headersSent) {
        nodeRes.statusCode = statusCode;
        nodeRes.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      nodeRes.end(JSON.stringify(payload));
      return this;
    },
    send(body) {
      if (!nodeRes.headersSent) {
        nodeRes.statusCode = statusCode;
      }
      nodeRes.end(body);
      return this;
    }
  };
}

function localApiProxyPlugin() {
  return {
    name: 'local-api-proxy',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      if (env.RAWG_API_KEY && !process.env.RAWG_API_KEY) {
        process.env.RAWG_API_KEY = env.RAWG_API_KEY;
      }

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const urlObj = new URL(req.url, 'http://localhost');
        const pathname = urlObj.pathname;
        const query = Object.fromEntries(urlObj.searchParams.entries());

        try {
          let modulePath = null;
          if (pathname === '/api/games') {
            modulePath = '/api/games.js';
          } else if (pathname === '/api/genres') {
            modulePath = '/api/genres.js';
          } else if (pathname === '/api/platforms') {
            modulePath = '/api/platforms.js';
          } else if (pathname.startsWith('/api/games/')) {
            const gameId = decodeURIComponent(pathname.slice('/api/games/'.length));
            if (gameId && !gameId.includes('/')) {
              query.id = gameId;
              modulePath = '/api/games/[id].js';
            }
          }

          if (!modulePath) {
            const compatRes = createVercelCompatibleRes(res);
            compatRes.status(404).json({ error: 'Endpoint de API no encontrado.' });
            return;
          }

          const mod = await server.ssrLoadModule(modulePath);
          const compatReq = {
            method: req.method,
            query,
            headers: req.headers
          };
          const compatRes = createVercelCompatibleRes(res);
          await mod.default(compatReq, compatRes);
        } catch (err) {
          const compatRes = createVercelCompatibleRes(res);
          compatRes.status(500).json({ error: 'Error interno en el proxy local.' });
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), localApiProxyPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setup.js'
  }
});
