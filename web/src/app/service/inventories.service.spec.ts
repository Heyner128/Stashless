import { API, describeApiCalls } from '../../testing/api';
import { InventoriesService } from './inventories.service';

const shop = { name: 'Shop', description: 'Front', items: [{ skuId: 'sku1', quantity: 4, reorderPoint: 2 }] };

describe('InventoriesService', () => {
  describeApiCalls(InventoriesService, [
    { name: 'lists the inventories', call: (s) => s.getInventories(), method: 'GET', url: `${API}/inventory`, reply: [{ id: '1' }] },
    { name: 'gets one inventory', call: (s) => s.getInventory('1'), method: 'GET', url: `${API}/inventory/1`, reply: { id: '1' } },
    { name: 'creates an inventory with its items', call: (s) => s.createInventory(shop), method: 'POST', url: `${API}/inventory`, body: shop, reply: { id: '1' } },
    { name: 'saves an inventory with its items', call: (s) => s.updateInventory('1', shop), method: 'PUT', url: `${API}/inventory/1`, body: shop, reply: { id: '1' } },
    { name: 'deletes an inventory', call: (s) => s.deleteInventory('1'), method: 'DELETE', url: `${API}/inventory/1`, reply: null },
    { name: 'pages the history', call: (s) => s.getMovements('1', { page: 2 }), method: 'GET', url: `${API}/inventory/1/movements?page=2`, reply: { items: [], page: 2, totalPages: 3 } },
    { name: 'filters the history by one item', call: (s) => s.getMovements('1', { sku: 'sku1' }), method: 'GET', url: `${API}/inventory/1/movements?page=0&sku=sku1`, reply: { items: [], page: 0, totalPages: 1 } },
  ]);
});
