---
status: accepted
---

# SKUs belong to the catalog; an item is only a SKU's quantity and reorder point in one inventory

A shop stocks the same T-shirt in its warehouse and on its shop floor, and expects it to be one thing with one price. So a SKU is a catalog record (product, chosen option values, price) that any number of inventories can stock. An item is that SKU in one inventory and carries only what differs per inventory: the quantity and the reorder point. Removing an item never deletes the SKU, and an inventory can't rename or reprice it.

## Considered options

- **One SKU per inventory item** (what adding an item did until this decision): every inventory has its own copy, so the same T-shirt can drift in name and price between inventories, and transfers and stock counts across inventories have no common thing to refer to.
- **A SKU-wide reorder point with per-inventory overrides** (the first plan for #59): rejected because "low" is judged per inventory anyway, and a warehouse and a shop floor rarely want the same number.
- **Per-inventory prices**: rejected for now; small shops sell at one price, and per-location pricing belongs with sales orders if it is ever needed.

## Consequences

Before this decision, adding an item created a new SKU, removing an item or an inventory deleted its SKUs, the reorder point was stored on the SKU, and the item form edited the SKU's name and price. Now SKUs are made and priced on the product's page, and an item picks one. SKUs created per item before the change stay as separate SKUs.
