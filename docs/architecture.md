# Architecture

Stashless is a small inventory app: users describe their **products** (with options such as Size or
Colour, and the **SKUs** that combine them) and keep **inventories** that say how many of each SKU
they hold. This page explains how the code is organised and why.

- [Runtime view](#runtime-view): the services and how a request travels
- [Backend: domain-driven design](#backend-domain-driven-design): bounded contexts, layers, aggregates
- [Authentication and authorization](#authentication-and-authorization)
- [Demo accounts](#demo-accounts)
- [Frontend](#frontend)
- [Security](#security)
- [Persistence](#persistence)
- [Build, test and deploy](#build-test-and-deploy)
- [Design decisions](#design-decisions)

## Runtime view

```mermaid
flowchart LR
    browser([Browser])
    cf[Cloudflare]
    caddy[Caddy<br/>reverse proxy]
    web[web<br/>Angular SSR · Express<br/>:4000]
    auth[auth server<br/>Spring Authorization Server<br/>:8090 /auth]
    api[API<br/>Spring resource server<br/>:8080 /api]
    db[(PostgreSQL)]

    browser --> cf --> caddy
    caddy -- "/auth*" --> auth
    caddy -- "/api*" --> api
    caddy -- "everything else" --> web
    auth --> db
    api --> db
    api -. "JWKS (public keys)" .-> auth
```

| Service | What it does |
|---|---|
| **web** | Serves the Angular single-page app, rendered on the server first (SSR) and then run in the browser. |
| **auth** | An OpenID Connect provider. It owns accounts: signup, login pages, profile, demo accounts. It issues signed JWTs and serves its own small Angular app for the login and signup pages. |
| **api** | The REST API for products (saved with their options and SKUs) and inventories (saved with their items). It accepts only JWTs signed by the auth server. |
| **PostgreSQL** | One database shared by both Spring apps. The schema is managed by Liquibase. |
| **Caddy** | Routes by path, so the whole app lives on one origin: no CORS in production, and cookies stay first-party. Adds security headers. |

## Backend: domain-driven design

The backend is a Gradle multi-module Kotlin project. The package tree is the same in every module
(`me.heyner.stashless.<context>.<layer>`), so a context can live partly in `stashless-core` (shared
by both apps) and partly in the app that owns its use cases.

| Module | Contents |
|---|---|
| `stashless-core` | Every context's domain (entities, repositories), shared application services, error handling, localization, Liquibase changelog |
| `stashless-authorization-server` | The identity context's interfaces and infrastructure: OIDC, login pages, profile, demo accounts |
| `stashless-api` | The catalog and inventory REST controllers, and the API's security |

### Bounded contexts

```mermaid
flowchart TB
    subgraph identity["identity"]
        User["User (+ Authority)"]
    end
    subgraph catalog["catalog"]
        Product
        Option
        SKU
    end
    subgraph inventory["inventory"]
        Inventory["Inventory<br/>(SKU id → item: quantity, reorder point)"]
    end
    shared["shared<br/>domain exceptions, error handling, security config"]

    catalog -- "owner id" --> identity
    inventory -- "owner id" --> identity
    inventory -- "SKU ids" --> catalog
    catalog -. "is a SKU stocked? (before deleting)" .-> inventory
```

| Context | Aggregates | Responsibility |
|---|---|---|
| **identity** | `User` (+ `Authority`) | Accounts, passwords, profiles, demo accounts |
| **catalog** | `Product`, `Option`, `SKU` | What a user sells: products, their options and values, and the SKUs (one value per option, a cost price and a margin) |
| **inventory** | `Inventory` (+ `Item`, `StockMovement`) | Where stock is: each inventory maps SKU ids to items (quantity and reorder point, which give the item's status: out of stock, low or fine), and every change to a quantity is recorded as a movement. One SKU can be an item in several inventories; removing an item never deletes the SKU (ADR-0001) |
| **shared** | none | Domain exceptions, the problem-details error handler, CORS, localization and security configuration |

Aggregates reference each other **by id, not by object**:
- `Product.userId` and `Inventory.userId` point to the owner.
- `SKU.productId` and `Option.productId` point to the product.
- An inventory's items are keyed by SKU id.
- A product is saved with its options and SKUs, and an inventory with all its items, in one request: one transaction, so a failed save changes nothing.

So each aggregate loads and saves on its own, and no JPA relationship crosses a context boundary.

**Stock only changes through a movement.** `Inventory.stock` and `unstock` are the only ways to change a quantity, and each returns a `StockMovement` (what changed, the quantity after, the reason, who and when) that the service saves. Movements never change. They keep the SKU's id without a foreign key and a copy of its name, so a removed item's history stays; deleting an inventory deletes its history. The history is served newest first, paged, at `GET /users/{username}/inventory/{id}/movements`.

Rules between contexts:
- Use cases cross contexts only through the other context's **repository or application service**.
  For example, `InventoryService` uses `SKUService` and `UserService`, and `ProductService` asks
  `InventoryRepository` whether a SKU is stocked before deleting it.
- Never cross through the other context's controllers.
- A new feature goes in the context that owns the data it changes.

### Layers

Each context has the same four layers:

```mermaid
flowchart LR
    interfaces["interfaces<br/>REST controllers"] --> application["application<br/>use-case services, DTOs,<br/>MapStruct mappers, validation"]
    application --> domain["domain<br/>entities, repository interfaces"]
    infrastructure["infrastructure<br/>Spring Security, CORS, locale,<br/>OAuth2 persistence"] -.-> application
    infrastructure -.-> domain
```

- **domain**: rich entities.
  - Regular Kotlin classes whose properties have `protected set`, so state changes only through
    methods that name their intent: `Inventory.stock/unstock`, `SKU.select`, `Product.update`,
    `User.changePassword/updateProfile`.
  - Invariants live there. For example, `SKU.select` rejects an option from another product or an
    unknown value, and `User.changePassword` checks the current password.
  - Collections are mapped on a private backing property and exposed read-only.
  - Equality is by identity and works through Hibernate proxies.
- **application**: one service per use case group.
  - A service loads aggregates, calls domain methods, saves them, and maps the result to an output
    DTO with a MapStruct mapper. Mappers only map *out* of entities, never into them.
  - Input DTOs carry Bean Validation constraints.
- **interfaces**: thin controllers. Each one delegates to a single application service.
- **infrastructure**: framework configuration only, with no business rules.

### Errors and languages

- Domain errors extend `LocalizedException(messageKey, args)`.
- `ApiExceptionHandler`, shared by both apps, turns them into RFC 9457 problem details. The
  `detail` is localized from `messages[_es|_fr].properties` into the language of the request, which
  the SPA sends as `Accept-Language`, so the UI shows the server's message as is.
- Bean Validation messages follow the same path.

## Authentication and authorization

The SPA is a **public OAuth 2.0 client**. It uses the authorization code flow with PKCE, and has no
client secret and no other grant types.

```mermaid
sequenceDiagram
    participant B as Browser (SPA)
    participant A as Auth server
    participant P as API

    B->>A: /oauth2/authorize (code challenge)
    A-->>B: login page (or demo, see below)
    B->>A: POST /login (username, password, CSRF token)
    A-->>B: redirect to the SPA with an authorization code
    B->>A: POST /oauth2/token (code + verifier)
    A-->>B: access token + ID token (JWT, RSA-signed)
    B->>P: GET /api/users/{me}/products (Bearer token)
    P->>A: JWKS (cached)
    P-->>B: data, if {me} is the token's subject
```

- **Per-user data.** Every API path is under `/users/{username}/…`, and the API allows a request
  only when `{username}` equals the token's subject. The auth server's profile endpoint
  (`/users/{username}`) applies the same rule. Anything else is denied.
- **Signing key.** In production the tokens are signed with a fixed RSA key (`JWT_SIGNING_KEY`), so
  a deploy doesn't invalidate every session.
- **Stored state.** Registered clients, authorizations and consents are stored in PostgreSQL through
  JPA. Their JSON columns are read back with Spring Security's allow-listed object mapper.
- **Expired sessions.** When a token expires or the API rejects one, the SPA starts a new login and
  then returns the user to the page they were on.

## Demo accounts

Stashless is a portfolio project, so a visitor can use it without signing up:

```mermaid
flowchart TD
    visit[Visitor opens the app] --> login[Auth server login page]
    login -->|"page calls POST /demo?auto"| cookie{Cookies?}
    cookie -->|"stashless_auto_demo=off<br/>(logged out, or used a real account)"| form[Show login form<br/>+ Try the demo + sign up]
    cookie -->|"stashless_demo token<br/>of a living account"| same[Sign in to the same demo account]
    cookie -->|none| create[Create a demo account<br/>with sample data, set cookie]
    same --> app[App with a banner:<br/>deleted on date]
    create --> app
    form -->|Try the demo| same
```

- **Creating and finding accounts.** `DemoAccountService`, in identity's application layer, creates
  the account: a random username, a password nobody knows, and an expiry date. It seeds sample
  products, SKUs and inventories through the catalog and inventory repositories. The cookie holds a
  random token; only its SHA-256 hash is stored on the user.
- **Signing in.** `DemoController` signs the visitor in on the session. The OIDC flow then finishes
  as it would after a normal login.
- **Telling the SPA.** The ID token carries a `demo_expires_at` claim. The SPA uses it to show a
  warning banner on every page and to make the profile read-only. The domain also refuses to change
  a demo account (`DemoAccountException`).
- **Deleting expired accounts.** An hourly job deletes accounts more than 7 days old, together with
  their data and stored authorizations.
- **No crawler accounts.** Accounts are created only by a `POST` from the login page's JavaScript,
  so crawlers don't create them.
- **Turning it off.** `DEMO_ENABLED=false` (`stashless.demo.enabled`) makes `/demo` answer 404, and
  the login page then shows only the login form and the sign-up link. Demo accounts that already
  exist still expire and are deleted.

## Frontend

The Angular workspace (`web/`) holds two apps:

| App | Served by | Contents |
|---|---|---|
| `app` | the `web` container (SSR) | The application: home, products, inventories, profile |
| `auth` | the auth server, as static files | The login and signup pages |

- **Change detection and state.** Change detection runs without zone.js (zoneless), components use
  `OnPush` and signals, and pages are lazy-loaded.
- **HTTP interceptors** (`web/src/shared`): add the access token and log in again on a 401, send the
  page's language, and turn problem details into error messages.
- **Look.** Angular Material, themed to the Stashless design system: tokens, light and dark mode,
  white cards on a grey page. Screens are assembled from a small kit, global classes in
  `web/src/scss/_kit.scss` and components in `web/src/app/ui/` (dialog layout, disclosure row,
  stepper, segmented control, select, multiple input), listed in the
  [design system](design-system/README.md#the-kit-what-screens-are-built-from). CI's
  `npm run lint:styles` stops screens from setting their own shadows, radii or colours.
- **Languages.** English, Spanish and French through `@angular/localize`. Production builds one
  bundle per language.

## Security

The app is public on the internet. In summary:

- **CSRF.**
  - The API and the auth server's `/users/**` use only bearer tokens and never cookies, so CSRF
    protection is off there, as Spring recommends for token-only endpoints. They are stateless.
  - The auth server's session pages (the login form and `/demo`) use a cookie CSRF token
    (`XSRF-TOKEN`, `SameSite=Strict`), which the pages send back.
- **Exposure.**
  - Only the actuator `health` endpoint is public, and Caddy hides actuator paths as well.
  - API docs run only in development.
  - Error pages never include messages or stack traces.
- **Transport.** Caddy trusts only Cloudflare's forwarded headers, so the apps see HTTPS. That makes
  cookies `Secure` and enables HSTS.
- **Headers.** Every response gets HSTS, `nosniff`, `X-Frame-Options: DENY`, a referrer policy, a
  permissions policy and a Content Security Policy that sets `frame-ancestors`, `base-uri`,
  `object-src` and `form-action`.
- **Passwords.** Passwords are hashed with BCrypt and must meet a strength rule. Changing one
  requires the current password.
- **Database.** The database port is bound to the server's localhost only.

## Persistence

- **Schema.** PostgreSQL, with the schema in Liquibase (`stashless-core/src/main/resources/db/changelog`).
  Hibernate never changes the schema (`ddl-auto: none`; tests use `validate`). Every entity change
  needs a migration.
- **Tests.** Integration tests run against a real PostgreSQL started by Testcontainers, with the
  migrations applied, so tests catch any entity that doesn't match the schema.

## Build, test and deploy

- **Build.** Gradle (Kotlin DSL) with convention plugins in `buildSrc`: Kotlin, Spring, Spotless
  (ktfmt), JaCoCo with a 50% coverage gate, Liquibase, and a frontend build that packs the auth
  pages into the auth server's jar.
- **Tests:**
  - JUnit with Testcontainers for the backend.
  - Vitest for the Angular components.
  - Playwright end-to-end tests that start PostgreSQL, both Spring apps and the SPA.
- **Deploy.** On `main`, GitHub Actions runs the end-to-end tests and builds the three images for
  ARM, pushing them to GHCR. A self-hosted runner on the production machine (a Raspberry Pi) then
  pulls the images and restarts `docker compose`.

## Design decisions

| Decision | Why |
|---|---|
| **JPA annotations and Spring Data interfaces in the domain layer** | A separate persistence model with mapping adapters would double the code for no gain at this size. Entities stay rich and protect their invariants; the framework annotations are the accepted cost. |
| **Aggregates reference each other by id** | Clear boundaries between contexts, no lazy-loading across them, and each aggregate is saved on its own. |
| **A separate authorization server** | Login, tokens and accounts are isolated from the business API. The API is a plain resource server that only checks signatures and ownership. |
| **Ownership in the URL, checked against the token** | One rule in the security configuration covers every endpoint, instead of checks spread through the services. |
| **Shared `stashless-core` module** | Both apps need the `User` aggregate and the error handling; the domain lives in one place. |
| **One origin behind a path-routing proxy** | No CORS in production, first-party cookies, and one place for headers and TLS. |
| **Demo accounts instead of a shared demo login** | Each visitor gets private, realistic data that can be changed freely and disappears on its own. |
