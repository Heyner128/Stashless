import { API, describeApiCalls } from '../../testing/api';
import { InventoriesService } from './inventories.service';
import { Item } from '../model/item';

const item = { uuid: 'sku1', productUuid: 'p1', name: 'TSHIRT-M', costPrice: 6.5, marginPercentage: 120, options: { Size: 'M' }, quantity: 4, reorderPoint: 2 } as Item;
const { uuid: _, ...newItem } = item;

describe('InventoriesService', () => {
  describeApiCalls(InventoriesService, [
    { name: 'lists the inventories', call: (s) => s.getInventories(), method: 'GET', url: `${API}/inventory`, reply: [{ id: '1' }] },
    { name: 'gives an empty list for an empty answer', call: (s) => s.getInventories(), method: 'GET', url: `${API}/inventory`, reply: null, returns: [] },
    { name: 'gets one inventory', call: (s) => s.getInventory('1'), method: 'GET', url: `${API}/inventory/1`, reply: { id: '1' } },
    { name: 'creates an inventory', call: (s) => s.createInventory({ name: 'Shop', description: 'Front' }), method: 'POST', url: `${API}/inventory`, body: { name: 'Shop', description: 'Front' }, reply: { id: '1' } },
    { name: 'renames an inventory', call: (s) => s.updateInventory('1', { name: 'Store' }), method: 'PUT', url: `${API}/inventory/1`, body: { name: 'Store' }, reply: { id: '1' } },
    { name: 'deletes an inventory', call: (s) => s.deleteInventory('1'), method: 'DELETE', url: `${API}/inventory/1`, reply: null, returns: {} },
    { name: 'lists its items', call: (s) => s.getInventoryItems('1'), method: 'GET', url: `${API}/inventory/1/item`, reply: [item] },
    { name: 'adds an item', call: (s) => s.createInventoryItem('1', newItem), method: 'POST', url: `${API}/inventory/1/item`, body: newItem, reply: item },
    { name: 'saves an item', call: (s) => s.updateInventoryItem('1', item), method: 'PUT', url: `${API}/inventory/1/item/sku1`, body: item, reply: item },
    { name: 'removes an item', call: (s) => s.deleteInventoryItem('1', 'sku1'), method: 'DELETE', url: `${API}/inventory/1/item/sku1`, reply: null, returns: {} },
    { name: 'pages the history', call: (s) => s.getMovements('1', { page: 2 }), method: 'GET', url: `${API}/inventory/1/movements?page=2`, reply: { items: [], page: 2, totalPages: 3 } },
    { name: "filters the history by one item", call: (s) => s.getMovements('1', { sku: 'sku1' }), method: 'GET', url: `${API}/inventory/1/movements?page=0&sku=sku1`, reply: { items: [], page: 0, totalPages: 1 } },
  ]);
});
