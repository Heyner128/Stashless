/** One sellable version of a product: a value for each option, and its price. */
export type Sku = {
  /** Empty until saved. */
  id?: string;
  productUuid?: string;
  productName?: string;
  name: string;
  costPrice: number;
  marginPercentage: number;
  /** Option name → chosen value. */
  options: Record<string, string>;
}
