
export type Item = {
  uuid: string
  productUuid: string;
  costPrice: number;
  marginPercentage: number;
  name: string;
  options: Record<string, string>;
  quantity: number;
  /** At or under it the stock is low; empty: never low. */
  reorderPoint?: number | null;
}


export type NewItem = Omit<Item, 'uuid'>;