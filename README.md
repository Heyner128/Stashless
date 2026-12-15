# Stashless

Stashless is a lightweight inventory management app for small businesses: describe your products
and their variants, then track how many of each you hold in every inventory.

**Try it: [stashless.heyner.me](https://stashless.heyner.me).** No signup is needed. Your first
visit opens a demo account with sample data, kept for 7 days and then deleted.

## Features

- **Products with variants**: options such as Size or Colour, and the SKUs that combine them, each
  with a cost price and margin.
- **Inventories**: stock levels per SKU, in as many inventories (warehouse, shop…) as you need.
- **Accounts**: sign up, or try the demo. Each user sees only their own data.
- **English, Spanish and French**, picked from the browser's language.
- **Light and dark mode**, following the system or chosen in the user menu.
- **Works on phones**, laid out after GitHub's responsive sizes.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Kotlin 2.5 on Java 25, Spring Boot, Spring Security, Spring Authorization Server (OIDC), Spring Data JPA, MapStruct |
| Frontend | Angular 22 (zoneless, signals, SSR), Angular Material, `@angular/localize` |
| Data | PostgreSQL, Liquibase |
| Tests | JUnit + Testcontainers, Vitest, Playwright |
| Delivery | Docker Compose, Caddy, GitHub Actions (images on GHCR, deployed to a Raspberry Pi behind Cloudflare) |

## Architecture

```mermaid
flowchart LR
    browser([Browser]) --> caddy[Caddy]
    caddy -- "/auth" --> auth[Authorization server<br/>accounts, login, tokens]
    caddy -- "/api" --> api[REST API<br/>products, inventories]
    caddy -- "/" --> web[Angular SSR]
    auth --> db[(PostgreSQL)]
    api --> db
```

The backend follows domain-driven design, with three bounded contexts:
- **identity**: users.
- **catalog**: products, options and SKUs.
- **inventory**: stock.

Each context has domain, application, interfaces and infrastructure layers. The SPA logs in with
OAuth 2.0 (authorization code + PKCE). The API accepts only JWTs from the authorization server, and
each user can reach only their own data.

**[Read the architecture doc →](docs/architecture.md)** It covers the contexts and their rules, the
login flow, the demo accounts, security and the design decisions.

## Development

Requirements: JDK 25, Docker (for PostgreSQL in tests and end-to-end runs) and Node, which Gradle
can install for you.

```bash
./gradlew :stashless-authorization-server:devRun   # auth server on :8090
./gradlew :stashless-api:devRun                    # API on :8080
cd web && npm install && npm start                 # app on http://localhost:4200
```

Without `DB_URL` the servers use an in-memory H2 database.

```bash
./gradlew test                  # backend tests (needs Docker)
cd web && npm test              # frontend unit tests
cd web && npm run e2e           # end-to-end: starts PostgreSQL, both servers and the app
```

## Self-hosting

Create a `.env` file at the repository root:

```ENV
DB_URL=jdbc:postgresql://db:5432/stashless
DB_USER=user
DB_PASSWORD=password
FRONTEND_URL=https://stashless.example.com
# A base64 PKCS#8 RSA key that signs the tokens. Without it, every restart logs everyone out.
# openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -outform DER | base64
JWT_SIGNING_KEY=...
```

Then start everything, served on port 8888:

```bash
docker compose up -d
```

Put it behind HTTPS (Cloudflare, or a TLS-terminating proxy). `conf/Caddyfile` trusts Cloudflare's
forwarded headers.
