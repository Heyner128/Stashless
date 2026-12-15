# Stashless

**Know what you have, in every place you keep it.**

Stashless is inventory tracking for small businesses that have outgrown the spreadsheet but don't
need an ERP. Describe what you sell once, with all its sizes and colours, then keep count of each
variant in your warehouse, your shop, your market stall or wherever else stock lives.

**[Try it now at stashless.heyner.me →](https://stashless.heyner.me)**

No signup and no email address needed. Your first visit opens your own demo account, already
filled with sample products and stock. You get the same account back for 7 days, and then it's
deleted along with everything in it.

## What you can do

### Describe your products once

Add a product with its name, brand and description, then the options it comes in, such as Size
(S, M, L) or Colour (black, white). Each combination you sell becomes a SKU with its own name, cost
price and margin, so a "black T-shirt, size M" is tracked apart from a "white T-shirt, size L".

### Track stock wherever it is

Create an inventory for each place you hold stock. Add SKUs to it with the quantity on hand and
update the counts as things arrive and sell. The same SKU can sit in several inventories with
different quantities.

### Use it anywhere

- **On your phone or at your desk.** The layout adapts from a phone to a wide screen.
- **In your language.** English, Spanish and French, picked from your browser.
- **Light or dark.** It follows your system, or pick one from the user menu.

### Keep your data yours

- Each account sees only its own products and inventories.
- Sign in with a standard, secure login (OAuth 2.0 with PKCE), and change your email or password
  from your profile.
- When you're ready to keep your data, sign up for a free account. Demo accounts are temporary.

## Run your own

Stashless is free and open source (MIT) and runs anywhere Docker does. Create a `.env` file at the repository
root:

```ENV
DB_URL=jdbc:postgresql://db:5432/stashless
DB_USER=user
DB_PASSWORD=password
FRONTEND_URL=https://stashless.example.com
# A base64 PKCS#8 RSA key that signs the login tokens. Without it, every restart logs everyone out.
# openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -outform DER | base64
JWT_SIGNING_KEY=...
# Optional: turn off the demo accounts opened on a first visit.
DEMO_ENABLED=false
```

Then start it. It's served on port 8888:

```bash
docker compose up -d
```

Put it behind HTTPS (Cloudflare or any TLS-terminating proxy).

## Contributing

You need JDK 25 and Docker. Gradle installs Node for you.

```bash
./gradlew :stashless-authorization-server:devRun   # login server on :8090
./gradlew :stashless-api:devRun                    # API on :8080
cd web && npm install && npm start                 # app on http://localhost:4200

./gradlew test                  # backend tests
cd web && npm test              # frontend unit tests
cd web && npm run e2e           # end-to-end tests
```

Built with Kotlin and Spring Boot, Angular and PostgreSQL. How it fits together is in
[docs/architecture.md](docs/architecture.md), what comes next in [docs/roadmap.md](docs/roadmap.md), and how
screens should look in the [design system](docs/design-system/README.md).
