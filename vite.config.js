import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIRTUAL_HTML_PATH = path.resolve(__dirname, 'index.html');

const VIRTUAL_HTML_DOCUMENT = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#7C3AED" />
    <title>HiHubble — Connect · Share · Belong</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>`;

function virtualHtmlEntryPlugin() {
  return {
    name: 'hi-hubble-virtual-html-entry',
    enforce: 'pre',
    resolveId(id) {
      if (id === 'index.html' || path.resolve(id) === VIRTUAL_HTML_PATH) {
        return VIRTUAL_HTML_PATH;
      }
      return null;
    },
    load(id) {
      if (path.resolve(id) === VIRTUAL_HTML_PATH) {
        return VIRTUAL_HTML_DOCUMENT;
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '/';
        const pathname = rawUrl.split('?')[0];
        const accept = req.headers.accept ?? '';

        const isAssetOrInternal =
          pathname.startsWith('/@') ||
          pathname.startsWith('/src/') ||
          pathname.startsWith('/node_modules/') ||
          /\.[a-zA-Z0-9]+$/.test(pathname);

        if (req.method === 'GET' && !isAssetOrInternal && accept.includes('text/html')) {
          try {
            const transformed = await server.transformIndexHtml(rawUrl, VIRTUAL_HTML_DOCUMENT);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(transformed);
            return;
          } catch (error) {
            next(error);
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [virtualHtmlEntryPlugin(), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    rollupOptions: {
      input: VIRTUAL_HTML_PATH,
    },
  },
});
