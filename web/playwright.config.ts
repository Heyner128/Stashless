import { defineConfig, devices } from '@playwright/test';

// Full stack for e2e: throwaway PostgreSQL (from Google's Docker Hub mirror: Docker Hub rate-limits CI runners) + auth server + API (dev profiles) + SPA dev server.
// Locally, servers already running on these ports are reused (and so is their database).
// The SPA gets its own port (not the dev 4200) so a dev server or another app there is never
// mistaken for it; env vars point the OIDC client and CORS at that origin.
const spa = 'http://localhost:4300';
const db = 'stashless-e2e-db';
const backendEnv = {
  DB_URL: 'jdbc:postgresql://localhost:55433/stashless',
  DB_USER: 'e2e',
  DB_PASSWORD: 'e2e',
  CORS_ALLOWEDORIGINS_0: spa,
  SPRING_SECURITY_OAUTH2_AUTHORIZATIONSERVER_CLIENT_STASHLESS_REGISTRATION_REDIRECTURIS_0: spa,
  SPRING_SECURITY_OAUTH2_AUTHORIZATIONSERVER_CLIENT_STASHLESS_REGISTRATION_REDIRECTURIS_1: `${spa}/`,
  SPRING_SECURITY_OAUTH2_AUTHORIZATIONSERVER_CLIENT_STASHLESS_REGISTRATION_POSTLOGOUTREDIRECTURIS_0: spa,
  SPRING_SECURITY_OAUTH2_AUTHORIZATIONSERVER_CLIENT_STASHLESS_REGISTRATION_POSTLOGOUTREDIRECTURIS_1: `${spa}/`,
};
// installNpm is skipped: it would rewrite node_modules while Playwright runs from it.
const gradle = (module: string) =>
  `../gradlew -p .. -q :${module}:devRun -x installNpm`;
const reuseExistingServer = !process.env['CI'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: spa,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command:
        `docker rm -f ${db} >/dev/null 2>&1; docker run --rm --name ${db} -p 55433:5432 ` +
        `-e POSTGRES_DB=stashless -e POSTGRES_USER=e2e -e POSTGRES_PASSWORD=e2e mirror.gcr.io/library/postgres:18-alpine`,
      port: 55433,
      reuseExistingServer,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      // Docker publishes the port before PostgreSQL accepts connections: wait for the real server.
      command:
        `until docker exec ${db} pg_isready -q -h 127.0.0.1 -U e2e; do sleep 1; done; ` +
        gradle('stashless-authorization-server'),
      url: 'http://localhost:8090/auth/.well-known/openid-configuration',
      env: backendEnv,
      reuseExistingServer,
      timeout: 600_000,
    },
    {
      command: gradle('stashless-api'),
      url: 'http://localhost:8080/api/actuator/health',
      env: backendEnv,
      reuseExistingServer,
      timeout: 600_000,
    },
    {
      command: 'npm start -- --port 4300',
      url: spa,
      reuseExistingServer,
      timeout: 120_000,
    },
  ],
});
