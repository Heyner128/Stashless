# Stashless product roadmap

Written Dec 15, 2026; updated the same day with open-source and AI-built alternatives. Screens for these features follow the [design system](design-system/README.md).

Stashless should spend 2027 closing the gap to entry-level paid tools like Sortly and BoxHero: stock history, low-stock alerts, barcodes, counts and purchase orders, then teams and integrations. Today it does the catalog well (products, options, SKUs, several inventories) in three languages, but it has none of the daily stock workflows those products charge $24–49 a month for.

Before any new feature, the screens get one clean design built on shared, documented components (phase **First**), so each feature after that only assembles existing styles and components. Then the plan runs in three phases:

1. **Now: make it useful every day.** A stock history, reorder points with alerts on a stock health home page, CSV import and export, and search in lists.
2. **Next: run the stockroom.** Barcodes and labels, phone scanning, stock counts, transfers between inventories, suppliers and purchase orders, and teams with roles.
3. **Later: grow with the business.** Sales orders, reports, Shopify and QuickBooks sync, a public API, and lot and serial tracking.

Manufacturing, accounting and shipping stay out of scope: Katana, Zoho and inFlow own those, and they would pull Stashless away from small shops.

The open-source and AI-built alternatives (below) change the order more than the list. The open-source tools that do stock well are either heavy (InvenTree, ERPNext, Odoo) or brand new (Inventari, Inventoros). The AI-built ones all ship the same thin app: products, stock in/out, a low-stock badge, a dashboard of number cards. So what sets Stashless apart is doing the basics properly: a real movement ledger, variants, import from the tool people use today, and data that stays private. Those come first; AI features come last and stay optional.

## Top priorities

First, the design phase: the shared component kit (#40) and feedback patterns (#41), then each screen (#42–#47) and a review of all of them (#48). Feature work waits for it.

After that, if only five features get built in 2027, build these, in this order:

1. **Stock history (the movement ledger).** Every alternative worth using has one, and every later feature writes to it. An app without it is a spreadsheet with a login.
2. **Reorder points and the stock health page.** "What do I need to buy?" is the first question owners ask, and the one thing the AI-built apps show (as a badge) without being able to act on it.
3. **Import from the tool people use today.** CSV import with ready-made column mappings for Sortly, BoxHero, Zoho, inFlow and plain spreadsheets, as Inventari does. Nobody switches if they must retype their catalog.
4. **Barcodes, labels and phone scanning.** The feature every paid rival puts on its first screen, and that BoxHero gives away free.
5. **Stock counts and transfers.** Cheap once the ledger exists, and they are what keep the numbers honest across several inventories, which Stashless already has.

## Comparable products

The closest rivals are the simple tools, Sortly and BoxHero: both have a free tier, and their first paid plan costs $24–49 a month for 2–3 users and 500–1,000 items. Zoho, inFlow, Katana and Odoo go further into orders, warehouses, manufacturing and accounting, at $39–699 a month. Prices are list prices on each vendor's pricing page.

| Product | Built for | Free plan | First paid plan | Stands out for |
| --- | --- | --- | --- | --- |
| [Sortly](https://www.sortly.com/pricing/) | Small teams tracking stock and equipment | 1 user, 100 items | Advanced, $49/mo: 2 users, 500 items | Phone scanning, barcode and QR labels, low-stock and date alerts, check-in/check-out, saved reports |
| [BoxHero](https://www.boxhero.io/pricing) | Small shops, simple stock in and out | 1 member, 100 items, 1 location | Business, $24/mo billed yearly: 3 members, 1,000 items, 3 locations | Scanning on the free plan, Excel import/export, low-stock alerts, stock counts, purchases and sales |
| [Zoho Inventory](https://www.zoho.com/inventory/pricing-comparison/) | Online sellers | 1 user, 50 orders/mo | Standard, $39/mo: 2 users, 500 orders/mo, 2 locations | Sales and purchase orders, serial and batch numbers, transfers and bins, Shopify, WooCommerce, Etsy and QuickBooks |
| [inFlow](https://www.inflowinventory.com/pricing) | Growing wholesalers and distributors | None | Lite, $99/mo billed yearly: 2 users, 1 location | Unlimited products and orders, label printing hardware, access rights, lot and serial add-ons |
| [Katana](https://katanamrp.com/pricing/) | Makers and small manufacturers | 30 SKUs, unlimited users | Advantage, custom contract | Variants, batch and serial with expiry, reorder points and forecasting, BOMs and production |
| [Odoo](https://www.odoo.com/pricing) | Businesses wanting a full suite | One app, unlimited users | Standard, CAD 44/user/mo (all apps) | Inventory inside an ERP: sales, purchasing, accounting, manufacturing |

Sortly and Zoho show lower first-year prices for yearly billing ($24 and $29 a month).

## Open-source alternatives

These are what someone who wants to self-host, or who won't pay per month, compares Stashless with. Licences and stacks are from each project's own pages.

| Project | Built for | Stock features | AI | Licence | Weight to self-host |
| --- | --- | --- | --- | --- | --- |
| [InvenTree](https://docs.inventree.org/en/stable/) | Parts and components for makers and small manufacturers | Parts in nested locations, serial numbers, suppliers, BOMs and build orders, REST API, plugins, phone app | None stated | MIT | Heavy: Python/Django, a five-service Docker stack, [2–4 GB of RAM](https://www.pistack.xyz/posts/snipe-it-vs-inventree-vs-partkeepr-self-hosted-inventory-guide-2026/) |
| [Inventari](https://github.com/InventariLabs/Inventari) | Home inventory and a light warehouse system for small businesses | Movement journal with stock at a past date, location tree, stock takes, numbered receipts and transfers, purchase and sales orders, labels and phone scanning, imports from Sortly, BoxHero, Zoho, inFlow, Odoo and Homebox | Product recognition from photos; an MCP server for agents | AGPL-3.0 | Docker Compose, arm64 images; FastAPI, React, PostgreSQL, Valkey. Version 0.x |
| [Inventoros](https://inventoros.com/) | Small-business warehouses | Variants, batches and serials, transfers, cycle counts, reorder points, purchase and sales orders, returns, reports with ABC analysis | MCP server only | AGPL-3.0 | One-command Docker install; Laravel, Vue. Several advertised features (CSV import, scanning) are marked "coming soon" |
| ERPNext, Odoo Community, Dolibarr | Businesses that want stock inside an ERP with sales and accounting | Full warehouse, orders and accounting | Varies | GPL / LGPL | Significant admin work ([comparison](https://freeinsteadof.com/blog/open-source-inventory-management-software)) |
| Homebox, Grocy, Shelf.nu, Snipe-IT | Household belongings, groceries, or company assets (laptops, equipment) | Items with locations, labels, warranties, check-out; not stock quantities for sale | None | Various | Light (Homebox is a single Go binary) |

What to take from them:

- **The ledger is table stakes.** Inventari and Inventoros both treat stock as a journal of numbered movements, not a number that gets overwritten. Stashless should too, from the first feature.
- **Import mappings win switchers.** Inventari ships mappings for six commercial tools. This is cheap to copy and removes the main reason not to try Stashless.
- **Stay light.** InvenTree needs gigabytes of RAM and ERPNext an administrator. Stashless runs in production on a Raspberry Pi; every feature should keep it that way.
- **Don't chase asset tracking.** Homebox, Shelf.nu and Snipe-IT own belongings and equipment (warranties, check-out, custody). That is a different product.

## AI-built alternatives

A growing number of inventory apps are generated with Lovable, Bolt, Cursor or Claude Code, almost all on Next.js and Supabase. Examples: [Inventa](https://github.com/Esteban7893/inventa) (built by three Claude Code agents), [a Next.js 16 dashboard](https://github.com/BoviliusMeidi/inventory-management), and [step-by-step tutorials](https://ayyazzafar.medium.com/how-to-build-an-inventory-management-system-with-claude-code-in-next-js-full-tutorial-2026-c0ca3cd61038) for building one in an afternoon. They look alike:

- One quantity per product, no variants; a "minimum stock" field shown as a red badge.
- Stock in and stock out, sometimes a movement list, rarely the reason or who did it.
- A dashboard of four number cards and a revenue chart as the home page.
- Security left to the database's row-level rules. Those rules are easy to get wrong: Lovable's default policies left [170 apps' databases readable](https://www.superblocks.com/blog/lovable-rls-breach) ([CVE-2025-48757](https://www.sentinelone.com/vulnerability-database/cve-2025-48757/)), and later scans found thousands more leaking data.
- Tests that run against the production database, and no way to self-host.

Commercial tools add AI on top of a working ledger instead: BoxHero has an [assistant that builds reports from plain questions](https://www.boxhero.io/blog/ai-inventory-management-small-business), Inventari recognises products from photos, and Inventari and Inventoros expose an MCP server so agents can read and change stock. Demand forecasting is the most advertised AI feature, but it needs months of movement history to say anything.

What this means for Stashless:

- **Compete on what the generated apps skip:** variants, a ledger with reasons, per-user isolation enforced by the server (already the case), tests, and self-hosting.
- **Look made, not generated.** The design system's "what we don't do" list is exactly the generated look; keep following it.
- **Add AI only where it saves typing**, after the data it needs exists: a read-only MCP server and plain-language questions once the public API is there, forecasting only once there is a year of history.

## Where Stashless stands

Stashless matches its rivals on the catalog and on several locations, but lacks every stock workflow below it, including the ones BoxHero gives away free. It already has product options that generate SKUs, several inventories per user, English, Spanish and French, dark mode and pages that adapt to phones. "Paid" means the feature needs a paid plan; "Not listed" means the pricing page does not name it.

| Feature | Stashless | Sortly | BoxHero | Zoho Inventory | inFlow | Katana |
| --- | --- | --- | --- | --- | --- | --- |
| Several locations | Yes (inventories) | Not listed | Paid: 3, more as add-on | 2–10 by plan | Yes, 1 on Lite | Yes |
| Stock history | No | Yes | 30 days free, unlimited paid | Not listed | Not listed | Not listed |
| Low-stock alerts, reorder points | No | Paid | Paid | Yes | Yes | Yes |
| Barcode scanning | No | Yes | Yes | Not listed | Yes | Yes |
| Barcode labels | No | Paid | Paid | Yes | Yes | PDF only |
| Stock counts | No | Yes | Paid | Yes | Yes | Yes |
| Transfers between locations | No | Not listed | Not listed | Yes | Yes | Not listed |
| Purchase orders | No | Paid (Ultra) | Paid | Yes | Yes | Yes |
| Sales orders | No | Not listed | Paid | Yes | Yes | Yes |
| Spreadsheet import/export | No | Import | Yes | Not listed | Yes | Not listed |
| Team roles | No | Paid (Premium) | Paid | Yes | Paid (Core) | Yes |
| Lot and serial numbers | No | Not listed | Not listed | Yes | Add-on | Yes |
| Accounting or store sync | No | QuickBooks (Premium) | Not listed | Shopify, QuickBooks, Xero | Shopify, QuickBooks, Xero | Shopify, QuickBooks, Xero |
| Public API | No | Enterprise | Yes | Yes | Add-on | Yes |
| Mobile app | Responsive web | Yes | Yes | Yes | Yes | Yes |

## Roadmap

Every later feature builds on the stock history shipped first:

```mermaid
flowchart LR
    subgraph now["Now · Jan–Mar 2027"]
        history[Stock history]
        reorder[Reorder points<br/>+ stock health]
        email[Low-stock email]
        csv[CSV import/export]
        search[Search and filters]
        photos[Product photos]
    end
    subgraph next["Next · Apr–Jun 2027"]
        barcodes[Barcodes and labels]
        scan[Phone scanning]
        counts[Stock counts]
        transfers[Transfers]
        po[Suppliers and<br/>purchase orders]
        teams[Teams and roles]
    end
    subgraph later["Later · Jul–Dec 2027"]
        sales[Sales orders]
        reports[Reports]
        shopify[Shopify sync]
        accounting[QuickBooks and Xero]
        api[Public API and webhooks]
        lots[Lot, serial and expiry]
        offline[Offline stockroom app]
        mcp[MCP server and<br/>plain-language questions]
    end
    history --> reorder --> email
    reorder --> po
    teams --> po
    history -- "gate: stock history" --> counts & transfers
    barcodes --> scan --> counts
    scan --> offline
    teams -- "gate: shared workspaces" --> sales & api
    sales --> shopify
    po --> accounting
    history --> reports --> accounting
    history --> lots
    api --> mcp
```

The next phase starts once its gate is met: counts, transfers and purchase orders need the stock history, and sales orders and the public API need shared workspaces.

## Features by phase

The stock history comes first because alerts, counts, transfers, purchase orders and reports all write to it or read from it. The backlog is on GitHub: one issue per feature ([#20–#39](https://github.com/Heyner128/Stashless/issues?q=label%3Aroadmap)), with acceptance criteria and dependencies, in a milestone per phase. Sizes assume one developer: S is under a week, M is 1–2 weeks, L is 3–5 weeks. Work is picked up in pieces small enough to review live after one deploy: the bigger features below are split into S issues (#49–#87), each with a "Check it live" step, and the feature's own issue keeps the checklist of its pieces.

### First: one clean design (Dec 2026–Jan 2027)

Milestone **First: one clean design**, label `design`. Each screen is rebuilt from the kit; anything a screen needs that the kit lacks is added to the kit, not styled on the screen.

| Issue | What it does | Size |
| --- | --- | --- |
| [#40](https://github.com/Heyner128/Stashless/issues/40) ~~Shared component kit and design-system docs~~ (done) | The page header, cards, list rows, stepper, dialog shell, fields, empty state and segmented control as documented components; `docs/design-system/` and its artifact rewritten for the new look | M |
| [#41](https://github.com/Heyner128/Stashless/issues/41) Feedback patterns | Saved/deleted messages (#49), delete confirmation (#50), field errors (#51), skeletons and empty states (#52), unsaved-changes warning (#53) | 5 × S |
| [#42](https://github.com/Heyner128/Stashless/issues/42) Login and signup | Logo, clear wording, field errors, demo as a second path, phones | S |
| [#43](https://github.com/Heyner128/Stashless/issues/43) Inventory and product lists | Inventory rows with stock (#54), product rows with variants and stock (#55), phone rows and first-run empty states (#56) | 3 × S |
| [#44](https://github.com/Heyner128/Stashless/issues/44) Error and not-found pages | A plain card with what happened and a way back | S |
| [#45](https://github.com/Heyner128/Stashless/issues/45) ~~Theme selector~~ (done) | One of the four mocked-up options | S |
| [#46](https://github.com/Heyner128/Stashless/issues/46) Profile | Built from the kit, demo variant included | S |
| [#47](https://github.com/Heyner128/Stashless/issues/47) History states | Skeleton, empty states, phone rows | S |
| [#48](https://github.com/Heyner128/Stashless/issues/48) Design review | Every screen at phone and desktop width, light and dark, English and French | S |

The home page is redesigned with the stock health page (#21), which replaces it.

### Now: make it useful every day (Jan–Mar 2027)

| Feature | What it does | Why | Size | Needs |
| --- | --- | --- | --- | --- |
| Stock history | Records every quantity change with its reason (received, sold, counted, adjusted, moved), who made it and when; shown per SKU and per inventory | Sortly and BoxHero both have it; today a changed quantity leaves no trace | M | — |
| Reorder points and stock health | A reorder point per SKU; a home page listing items that are low or out of stock (the plan in [`stock-health-dashboard.md`](stock-health-dashboard.md)) | The question owners ask first: what do I need to buy? | M | Stock history |
| Low-stock email | A daily email listing items under their reorder point | Paid feature at Sortly and BoxHero | S | Reorder points, an SMTP account |
| Spreadsheet import and export | Products, options, SKUs and quantities from and to CSV, with a report of rejected rows and ready-made column mappings for Sortly, BoxHero, Zoho and inFlow exports | Nobody retypes an existing catalog; BoxHero offers it free and Inventari ships the mappings | M | — |
| Search and filters | Search, sort and paging in product and inventory lists | Lists become unusable past a few hundred SKUs | S | — |
| Product photos | One or more photos per product, shown in lists | Sortly and Zoho show photos; people recognise items by sight | M | Cloudflare R2 storage |

### Next: run the stockroom (Apr–Jun 2027)

| Feature | What it does | Why | Size | Needs |
| --- | --- | --- | --- | --- |
| Barcodes and labels | A barcode per SKU (its own or generated), printable label sheets as PDF with barcode or QR code | Labels are what make scanning possible | M | — |
| Phone scanning | Scan with the phone camera in the browser to find a SKU and add or remove stock | Every rival has it; replaces typing on the stockroom floor | M | Barcodes, stock history |
| Stock counts | Count an inventory (all or part), see differences, apply them as adjustments | Keeps quantities honest; on every rival's plan | M | Stock history, scanning |
| Transfers | Move quantities between two inventories in one step | Stashless already has several inventories but no way to move stock between them | S | Stock history |
| Teams and roles | A shared workspace, invitations, owner, editor and viewer roles | Every paid rival plan includes 2 or more users; Stashless data is per person today. Built before purchase orders, so they start out per workspace | L | Changes every API address from the user to the workspace |
| Suppliers and purchase orders | Suppliers, purchase orders created from the low-stock list, receiving into an inventory with cost | Turns "what to buy" into an order; Sortly charges $149/mo for it | L | Reorder points, teams |

### Later: grow with the business (Jul–Dec 2027)

| Feature | What it does | Why | Size | Needs |
| --- | --- | --- | --- | --- |
| Sales orders | Orders for customers that reserve stock and remove it when shipped | Shows what is promised, not only what is on the shelf | L | Stock history, teams |
| Reports | Stock value, movements over time, slow-moving items; download as CSV or PDF, or by scheduled email | Owners need value and trends for accounting and buying | M | Stock history |
| Shopify sync | Two-way sync of products and stock levels with a Shopify store | The main sales channel of small online shops; Zoho, inFlow and Katana have it | L | Sales orders |
| QuickBooks and Xero | Send purchase costs and stock value to accounting | Removes double entry at month end | L | Purchase orders, reports |
| Public API and webhooks | Documented API with personal access tokens; webhooks on stock changes | Lets users connect their own tools; BoxHero, Zoho and Katana offer one | M | Teams |
| Lot, serial and expiry | Track lots or serial numbers per unit, with expiry dates and alerts | Needed for food, cosmetics and electronics | L | Stock history |
| Offline stockroom app | Installable web app that scans and queues changes without a connection | Sortly offers offline mobile access; stockrooms often have poor signal | M | Phone scanning |
| MCP server and plain-language questions | Let an assistant answer "what sold most last month?" or draft a purchase order through the public API, read-only at first | BoxHero, Inventari and Inventoros already offer this; it is cheap once the API exists | S | Public API |

## What to avoid

- **ERP creep.** Manufacturing (bills of materials, production), accounting, invoicing and shipping labels. Katana, Odoo, Zoho, inFlow and InvenTree cover those, and connecting to them beats copying them.
- **Asset and home inventory.** Warranties, check-in/check-out, custody, groceries. Homebox, Shelf.nu, Snipe-IT and Grocy own those.
- **A plugin system or marketplace.** Inventoros and InvenTree have one; for a small app it is a second product to maintain. A public API and webhooks are enough.
- **Advertising features before they work.** Inventoros lists features that are "coming soon". Each roadmap item ships whole or not at all.
- **AI as decoration.** No forecasting without history, no chat box on the home page, no AI-written product descriptions. AI that answers questions about the user's own stock, later, is fine.
- **The generated look.** KPI-card dashboards, gradients, pills (see the design system).
- **Weight.** Nothing that stops Stashless running on a Raspberry Pi: no extra queue, cache or search server until a feature cannot work without one.

## Decisions

The open questions were decided on Dec 15, 2026.

| Question | Decision | What it changes |
| --- | --- | --- |
| Pricing | Free and self-hosted; no hosted plan | No billing, plans or item limits to build |
| Teams or purchase orders first | Teams first | Teams and roles come before suppliers and purchase orders in Next, so purchase orders are per workspace from the start |
| First sales channel | Shopify | Shopify sync is the Later integration; WooCommerce and Etsy wait |
| Email sender | An SMTP account | Low-stock emails and invitations go out over SMTP; no email service to sign up for |
| Photo storage | Object storage on Cloudflare R2 | Photos stay off the Pi's disk |
| Licence | MIT | The repository gets an MIT LICENSE file and becomes open source |

## Sources

Open-source and AI-built alternatives, read on 15 Dec 2026:

- [InvenTree documentation](https://docs.inventree.org/en/stable/)
- [Inventari](https://github.com/InventariLabs/Inventari)
- [Inventoros](https://inventoros.com/)
- [Open-source inventory software compared (freeinsteadof.com)](https://freeinsteadof.com/blog/open-source-inventory-management-software)
- [Snipe-IT vs InvenTree vs PartKeepr (pistack.xyz)](https://www.pistack.xyz/posts/snipe-it-vs-inventree-vs-partkeepr-self-hosted-inventory-guide-2026/)
- [Grocy vs Homebox (selfhosting.sh)](https://selfhosting.sh/compare/grocy-vs-homebox/)
- [Inventa](https://github.com/Esteban7893/inventa), [BoviliusMeidi/inventory-management](https://github.com/BoviliusMeidi/inventory-management), [Claude Code inventory tutorial](https://ayyazzafar.medium.com/how-to-build-an-inventory-management-system-with-claude-code-in-next-js-full-tutorial-2026-c0ca3cd61038)
- [Lovable RLS exposure (Superblocks)](https://www.superblocks.com/blog/lovable-rls-breach), [CVE-2025-48757 (SentinelOne)](https://www.sentinelone.com/vulnerability-database/cve-2025-48757/)
- [BoxHero on AI for small-business inventory](https://www.boxhero.io/blog/ai-inventory-management-small-business)

Pricing pages read on 15 Dec 2026:

- [Sortly pricing](https://www.sortly.com/pricing/)
- [BoxHero pricing](https://www.boxhero.io/pricing)
- [Zoho Inventory plan comparison](https://www.zoho.com/inventory/pricing-comparison/)
- [inFlow pricing](https://www.inflowinventory.com/pricing)
- [Katana pricing](https://katanamrp.com/pricing/)
- [Odoo pricing](https://www.odoo.com/pricing)
