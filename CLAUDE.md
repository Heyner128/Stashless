# Stashless

Lightweight inventory management for small businesses: users own products (with options/variants → SKUs) and inventories (SKU + quantity items).

## Layout

Gradle multi-module (Kotlin DSL, Java 25) + Angular 20 frontend.

| Module | Role | Port / context path |
|---|---|---|
| `stashless-core` | Shared library: JPA entities, repositories, `UserService`, DTOs, validation, CORS/localization config, Liquibase changelog | — |
| `stashless-authorization-server` | Spring Authorization Server (OIDC, auth code + PKCE). Owns user signup/login (`/users`, `/login`, `/signup`). Serves the Angular `auth` bundle as static resources | `8090` `/auth` |
| `stashless-api` | OAuth2 resource server (JWT). REST CRUD for inventories, products, options, SKUs | `8080` `/api` |
| `web` | Angular workspace with two projects: `app` (main SPA, SSR via Express, port 4000) and `auth` (login/signup pages, built into the auth server jar) | `4200` dev / `4000` SSR |
| `buildSrc` | Convention plugins: java, spring, spring-library, spotless, errorprone, jacoco, liquibase, frontend | — |

## DDD structure

Java code is organised by **bounded context × layer** under `me.heyner.stashless`; the same package tree spans the Gradle modules (domain in `core`, application/interfaces in the module that owns the use case).

| Context | Aggregates | Lives in |
|---|---|---|
| `identity` | `User` (+`Authority`) | domain/application in `core`; `interfaces`/`infrastructure` (OIDC, login pages) in `authorization-server` |
| `catalog` | `Product`, `Option`/`OptionValue`, `SKU` | domain in `core`; application/interfaces in `api` |
| `inventory` | `Inventory` (items = `SKU` → quantity) | domain in `core`; application/interfaces in `api` |
| `shared` | domain exceptions (`EntityNotFoundException`, `ExistingEntityException`); cross-cutting Spring config | `core` (+ the API's resource-server `SecurityConfiguration`) |

Layers inside each context:

- `domain/` — entities and repository interfaces. **Deliberate tradeoff: JPA/Hibernate annotations and Spring Data interfaces live directly in the domain layer** (no separate persistence model or repository adapters). Keep it that way; don't introduce mapping layers.
  - Entities are rich: no class-level `@Setter`, protected no-arg constructor for JPA only, state changes go through intent-revealing methods (`Inventory.stock/unstock`, `SKU.selectOption(s)/update`, `Product.update`, `User.changePassword/updateProfile`, `Option(product, name, values)`). Collections are exposed read-only. Put invariants there (e.g. `SKU.selectOption` rejects options of another product / unknown values).
- `application/` — use-case services (`*Service`) and their input/output DTOs (`application/dto`), plus Bean Validation constraints (`identity/application/validation`). Services load aggregates, call domain methods, save, and map to output DTOs with ModelMapper (never ModelMapper *into* entities). Required fields are enforced on input DTOs with Bean Validation (`@NotNull`/`@NotBlank` + `@SuppressWarnings("NullAway.Init")`). Services may depend on other contexts' repositories/services (e.g. `InventoryService` → `SKUService`, `UserService`).
- `interfaces/` — REST controllers (and the auth server's login page controller). Thin: delegate to one application service.
- `infrastructure/` — Spring Security / CORS / locale / static-resource configuration. No business logic.

Rules of thumb: new feature → add to the owning context; cross-context data access goes through that context's repository or application service, never by reaching into another context's `interfaces`.

## Architecture

- **Auth flow**: SPA (`angular-oauth2-oidc`, client id `stashless`, public client + PKCE) → auth server issues JWTs → API validates via the auth server's JWKS. The registered client is defined in `application-as*.yml` and saved to the DB via `JdbcRegisteredClientRepository` on startup.
- **Authorization**: API endpoints are all under `/users/{username}/...`; `SecurityConfiguration` only allows access when `{username}` equals the JWT principal name. Data is per-user.
- **Domain** (`*/domain` packages in `stashless-core`): `User` 1–* `Product` 1–* `Option` 1–* `OptionValue`; `Product` 1–* `SKU` (each SKU picks one value per option via `sku_options`); `User` 1–* `Inventory` *–* `SKU` via `inventory_items` (with quantity). DTOs mapped with ModelMapper.
- **Frontend** (`web/src`): `app/` (components, services, `loginGuard`), `auth/` (login/signup), `shared/` (HTTP interceptors: requested-with, auth token/refresh, error; `authentication.service`). Zoneless change detection. API/auth URLs in `src/environments/`.
- **Deployment**: `docker-compose.yml` runs postgres, auth, api, web (SSR) and Caddy. `conf/Caddyfile` routes `/auth*` → auth, `/api*` → api, rest → web. GitHub Action on push to `main` deploys on a self-hosted runner.
- **Observability**: actuator endpoints fully exposed; Prometheus registry on the classpath.

## Configuration

- Spring profiles are composed: `core` + module prefix (`api` / `as`), with `-dev` / `-test` variants (e.g. `core,core-dev,api,api-dev`). The `run`, `devRun`, and test tasks in `spring-conventions` set these automatically.
- Env vars (`.env` at repo root, also imported by Spring): `DB_URL`, `DB_USER`, `DB_PASSWORD`, `FRONTEND_URL`, optional `OIDC_CLIENT_SECRET`. Without `DB_URL` it falls back to in-memory H2.
- Schema is managed by Liquibase (`stashless-core/src/main/resources/db/changelog`); Hibernate `ddl-auto: none` outside tests. Add new changesets under `migrations/`. Tests use H2 with `create-drop` and Liquibase disabled.

## Commands

```bash
./gradlew :stashless-authorization-server:devRun   # auth server (dev profiles)
./gradlew :stashless-api:devRun                    # API (dev profiles)
cd web && npm start                                # SPA dev server :4200
cd web && npm run start:auth                       # auth UI dev server

./gradlew test                                     # backend tests (JUnit, H2)
./gradlew spotlessApply                            # format Java (google-java-format)
./gradlew jacocoTestCoverageVerification           # 50% coverage gate
./gradlew :stashless-core:liquibaseUpdate          # apply migrations (reads .env)
cd web && npm test / npm run test:auth             # Karma/Jasmine

docker compose up --build -d                       # full stack on :8888
```

HTTP request samples for manual testing live in `http/` (IntelliJ HTTP client).

## Conventions

- Error Prone + **NullAway are errors** for `me.heyner` (disabled in tests); use JSpecify annotations. Wildcard imports are errors.
- Java formatted with google-java-format via Spotless.
- Lombok is available.
- Dependency versions live in `gradle/libs.versions.toml`.
