import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { environment } from '../environments/environment';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine({
  // Caddy (conf/Caddyfile) sets these; the SSR server is only reachable through it.
  trustProxyHeaders: ['x-forwarded-host', 'x-forwarded-proto'],
  // SSRF protection rejects any other Host with 400: the public host (same as the API's) plus
  // localhost for the container health check.
  allowedHosts: ['localhost', new URL(environment.apiBaseUrl).hostname],
});

/**
 * Example Express Rest API endpoints can be defined here.
 * Uncomment and define endpoints as necessary.
 *
 * Example:
 * ```ts
 * app.get('/api/**', (req, res) => {
 *   // Handle API request
 * });
 * ```
 */

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Each language is its own build under /<code>/ (angular.json i18n). Paths without one (the root,
 * links from before i18n) go to the browser's preferred language, keeping the rest of the URL.
 */
const locales = environment.locales;
app.use((req, res, next) => {
  if (locales.length === 0 || locales.some((l) => req.path === `/${l}` || req.path.startsWith(`/${l}/`))) {
    return next();
  }
  res.redirect(302, `/${req.acceptsLanguages(...locales) || locales[0]}${req.originalUrl}`);
});

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * The request handler used by the Angular CLI (dev-server and during build).
 */
export const reqHandler = createNodeRequestHandler(app);
