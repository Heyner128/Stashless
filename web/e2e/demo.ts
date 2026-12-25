/**
 * What a new demo account holds (DemoAccountService.addSampleData). Specs that open the demo read
 * these, so changing the sample data means changing this file, not every spec.
 */
export const DEMO = {
  warehouse: 'Warehouse',
  shop: 'Shop',
  /** In the Shop: 6 on hand, reorder point 10. */
  lowInShop: 'TSHIRT-M-BLACK',
  /** In the Shop: none left. */
  outInShop: 'NOTEBOOK-A5',
};
