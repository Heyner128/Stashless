# Plan: Stock health dashboard (design direction A)

Mockup: "A · Stock health" on the [design canvas](https://claude.ai/artifact/5kKwtXZKaQELM55BLuqXtt).

The home page answers "what do I need to do today?": four totals, a "Needs attention" table, a
health bar per inventory and a reorder count in the nav. Today the home page only links to
Products and Inventories.

## What is missing today

| Mockup element | Status |
|---|---|
| SKUs tracked, stock value at cost and at sale price | Computable now: `inventory_items` (quantity) × `SKU.costPrice`/`marginPercentage` |
| Low / out status, "Reorder at" column | **Missing:** there is no reorder point anywhere |
| Needs attention table, health bars, nav badge | Follow from the reorder point |
| Inventory filter | Computable now (`Inventory` per user) |
| Daily digest at 08:00 | **Missing:** no scheduler or e-mail; out of scope here (see the end) |

So the work is one new field (a reorder point for each SKU in each inventory) and one read-only
endpoint that does the sums.

## Rules

For one SKU in one inventory, with `quantity` and an optional `reorderPoint`:

- **Out**: `quantity == 0`
- **Low**: `reorderPoint != null && quantity <= reorderPoint` (and not out)
- **Healthy**: everything else (no reorder point = never low, so nothing changes for existing data)

Totals across the selected inventories (all of them by default):

- **SKUs tracked**: distinct SKU ids stocked.
- **Running low / Out of stock**: counted per (inventory, SKU) pair, because the same SKU can be
  low in the store and fine in the warehouse.
- **Value at cost**: Σ `quantity × costPrice`.
- **Value at sale price**: Σ `quantity × costPrice × (1 + marginPercentage / 100)`. This is how
  the item form already defines price.
- **Needs attention**: every out or low pair. Out first, then lowest `quantity / reorderPoint`,
  then name. The home page shows the first 5; "Open reorder list" shows all of them.

## Backend

### 1. Domain (`stashless-core`, `inventory/domain`)

- Add an `@Embeddable` `StockLevel(quantity: Int, reorderPoint: Int?)` with a `status()` that
  returns `OUT`/`LOW`/`HEALTHY` (an enum `StockStatus` in the same package). The rules live here.
- `Inventory._items` becomes `MutableMap<UUID, StockLevel>` (the same `inventory_items` table,
  with the quantity column plus a new `reorder_point` column via `@AttributeOverride`).
- `Inventory.stock(skuId, quantity, reorderPoint: Int? = null)` with a `require` check that both
  values are ≥ 0. `quantityOf` keeps its signature, and a new `stockLevelOf(skuId)` is added.
  `existsBySkuIdIn` (JPQL `key(it)`) is unchanged.
- Migration `migrations/004-inventory-item-reorder-point.yaml`: nullable `reorder_point int` on
  `inventory_items`. It must exist before the entity change, because tests validate the entities
  against the schema.

### 2. Item input/output

- `InventoryItemInputDto.reorderPoint: Int? = null` (`@field:PositiveOrZero`) and the same field on
  `InventoryItemOutputDto`. `InventoryService.addInventoryItem/updateInventoryItem` pass it to
  `stock(...)`.

### 3. Overview endpoint (`stashless-api`, `inventory/application` + `interfaces`)

`GET /users/{username}/overview?inventory={uuid}` (`inventory` optional). This sits under
`/users/{username}/...`, so `SecurityConfiguration` already limits it to its owner.

```json
{
  "skusTracked": 48, "productsTracked": 14,
  "low": 6, "out": 2,
  "valueAtCost": 12480.00, "valueAtSalePrice": 19300.00,
  "attention": [
    { "inventoryUuid": "…", "inventoryName": "Main store",
      "skuUuid": "…", "skuName": "Shirt L Red", "productName": "Shirt", "brand": "Acme",
      "quantity": 0, "reorderPoint": 5, "status": "OUT" }
  ],
  "inventories": [ { "uuid": "…", "name": "Main store", "skus": 22, "healthy": 17, "low": 4, "out": 1 } ]
}
```

- `InventoryOverviewService` loads `InventoryRepository.findByUserId`, then the SKUs with
  `SKURepository.findAllById` and their products (for name and brand) in one query each, and
  computes everything in memory. Output DTOs are `data class`es in `inventory/application/dto`.
  Brand and product name come from the catalog's repository, as CLAUDE.md allows for cross-context
  reads.
  `// ponytail: in-memory sums over all of a user's items; fine for small shops, move to a SQL aggregate if a user has thousands of SKUs.`
- `InventoryOverviewController` delegates to the service. An unknown or foreign `inventory` uuid
  returns 404 through the existing `EntityNotFoundException` handler.

## Frontend (`web/src/app`)

1. **Model and service:** `model/overview.ts` and an `overview()` method on
   `service/inventories.service.ts` (same base URL helper).
2. **`component/overview/`** replaces `HomeComponent` on the `''` route (lazy-loaded like the
   others). Everything is built from existing Material pieces, themed by `scss/material.scss`:
   - a header with greeting and subtitle ("N SKUs need attention across M inventories"), plus an
     `app-select` inventory filter (`All inventories` + each inventory) that refetches
   - four `mat-card` totals; the low and out numbers use the amber and red text colors from the mockup
   - "Needs attention" as a `mat-table` with SKU (+brand), inventory, on hand, reorder at and a
     status chip *with the word* (Out/Low), not color alone; each row links to that inventory's
     edit page
   - "Stock health by inventory": one stacked bar per inventory (plain flex `div`s, three
     segments) with a legend
   - an empty state when nothing needs attention ("All stocked") and a first-run state with no
     inventories (keeps today's two "Explore" links)
3. **Reorder list:** a `/reorder` route with the full `attention` list in the same table component.
   The nav gets a "Reorder list" item with a count badge, from the same overview call (layout
   fetches it once and after any inventory save).
4. **Item form:** an optional "Reorder at" number field in `inventories/item-form`, sent as
   `reorderPoint`.
5. The header's "Record stock" button links to `/inventories` for now (quick adjust is
   direction C).

## Tests

- **Domain unit tests** (`stashless-core`): `StockLevel.status()` at the edges (0, equal to the
  reorder point, above it, no reorder point); `stock` rejects negatives.
- **API integration test** (`stashless-api`, Testcontainers, next to `InventoryIntegrationTests`):
  - seed two inventories with healthy/low/out items and assert the totals, the attention order
    and the per-inventory counts
  - check the `inventory` filter, and that another user's username or inventory is refused (403/404)
- **Vitest:** an `overview.component.spec.ts` with a mocked service (totals rendered, chips have
  text, filter refetches, empty state), and the item-form sends `reorderPoint`.
- **Playwright:** extend `e2e/smoke.spec.ts`. After creating the product, create an inventory
  with one item at quantity 0, then assert that Home shows it under "Needs attention" as "Out".

## Order of work (each step ships on its own)

1. Migration + `StockLevel` + DTO field + item-form field. Users can set reorder points; nothing
   else changes.
2. The overview endpoint and its integration test.
3. The overview page replaces Home, plus the Vitest specs and the e2e step.
4. The reorder list route and the nav badge.

Steps 1–3 are about one PR each, and step 4 is small. Run `./gradlew spotlessApply test`,
`npm test` and `npm run e2e` before each merge. Pushing to `main` deploys.

## Out of scope / later

- **Daily digest e-mail** needs a mail provider, a scheduler (`@Scheduled`) and a per-user opt-in
  and hour. That's a separate plan, once reorder points are in use.
- **A reorder point per SKU across all inventories**: per inventory matches the mockup. Add a
  default on `SKU` only if setting it in each inventory becomes tedious.
- **Movement history and quick adjust** belong to direction C. Nothing here blocks it.

## Decisions taken (change before starting if you disagree)

- Low means `quantity <= reorderPoint` (inclusive), and an SKU without a reorder point is never low.
- Low/out counts are per inventory and SKU pair, not per SKU.
- Values are in one currency, unformatted by the API; the frontend formats them with the browser
  locale. There is no currency field today.
