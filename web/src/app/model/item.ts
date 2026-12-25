/** Out of stock at zero, low at or under the reorder point (the API applies the rule). */
export type StockStatus = 'OUT' | 'LOW' | 'OK';

/** A SKU as stocked in one inventory: the SKU's catalog details, then its quantity and reorder point here. */
export type Item = {
  skuId: string;
  productUuid: string;
  name: string;
  options: Record<string, string>;
  costPrice: number;
  marginPercentage: number;
  quantity: number;
  /** At or under it the item is low; empty: never low. */
  reorderPoint?: number | null;
  status: StockStatus;
}

/** What an inventory form sends for each item. */
export type ItemInput = {
  skuId: string;
  quantity: number;
  reorderPoint?: number | null;
}
