import { API, describeApiCalls } from '../../testing/api';
import { ProductsService } from './products.service';

const product = {
  name: 'Hoodie',
  description: 'Fleece',
  brand: 'Acme',
  options: [{ name: 'Size', values: ['S'] }],
  skus: [{ name: 'HOODIE-S', costPrice: 18, marginPercentage: 100, options: { Size: 'S' } }],
};

describe('ProductsService', () => {
  describeApiCalls(ProductsService, [
    { name: 'lists the products', call: (s) => s.getProducts(), method: 'GET', url: `${API}/products`, reply: [{ id: 'p1' }] },
    { name: 'gets one product', call: (s) => s.getProduct('p1'), method: 'GET', url: `${API}/products/p1`, reply: { id: 'p1' } },
    { name: 'creates a product with its options and SKUs', call: (s) => s.createProduct(product), method: 'POST', url: `${API}/products`, body: product, reply: { id: 'p1' } },
    { name: 'saves a product with its options and SKUs', call: (s) => s.updateProduct('p1', product), method: 'PUT', url: `${API}/products/p1`, body: product, reply: { id: 'p1' } },
    { name: 'deletes a product', call: (s) => s.deleteProduct('p1'), method: 'DELETE', url: `${API}/products/p1`, reply: null },
    { name: 'lists every SKU', call: (s) => s.getSkus(), method: 'GET', url: `${API}/skus`, reply: [{ id: 'sku1' }] },
  ]);
});
