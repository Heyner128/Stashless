# Stashless

Inventory management for small shops: a catalog of what they sell, and how much of it each of their stock locations holds.

## Catalog

**Product**:
Something a shop sells, described once (name, brand, description), whatever its sizes or colours.
_Avoid_: article, good

**Option**:
A way a product varies, with the values it can take (Size: S, M, L).
_Avoid_: attribute, property

**SKU**:
One sellable version of a product: the product with one value chosen for each of its options, and its price. It belongs to the catalog, so the same SKU, at the same price, can be stocked in several inventories.
_Avoid_: variant, item, product variant

**Price**:
What a SKU sells for: its cost price plus its margin, a percentage of the cost. Set once per SKU.
_Avoid_: sale price, retail price (as separate terms)

## Stock

**Inventory**:
A place that holds stock, such as a warehouse or a shop floor.
_Avoid_: location, store, warehouse (as the general term)

**Item**:
A SKU as stocked in one inventory: its quantity and reorder point there, nothing else. Removing an item from an inventory leaves the SKU and its stock in other inventories untouched.
_Avoid_: stock line, entry, SKU (when the inventory matters)

**Reorder point**:
The quantity at or under which an item needs reordering. Each inventory sets its own for each item; a SKU has none of its own.
_Avoid_: minimum stock, threshold, par level

**Low**:
An item that still has stock, but no more than its reorder point. An item without a reorder point is never low.
_Avoid_: running low, warning

**Out of stock**:
An item with a quantity of zero.
_Avoid_: out, empty, sold out
