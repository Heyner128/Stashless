import type { Mock } from 'vitest';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { of, throwError } from 'rxjs';
import { InventoryFormComponent } from './inventory-form.component';
import { InventoriesService } from '../../../service/inventories.service';
import { ProductsService } from '../../../service/products.service';
import { Inventory } from '../../../model/inventory';
import { Item } from '../../../model/item';
import { Sku } from '../../../model/sku';
import { InputTesting } from '../../../../testing/input';
import { NO_ANIMATIONS } from '../../../../testing/animations';

@Component({ template: '' })
class ListStub {}

const SKUS: Sku[] = [
  { id: 'sku-m', productUuid: 'p1', productName: 'T-shirt', name: 'TSHIRT-M', costPrice: 6.5, marginPercentage: 120, options: { Size: 'M' } },
  { id: 'sku-l', productUuid: 'p1', productName: 'T-shirt', name: 'TSHIRT-L', costPrice: 6.5, marginPercentage: 120, options: { Size: 'L' } },
];
const shopItem = (skuId: string, name: string, quantity: number) =>
  ({ skuId, name, options: {}, quantity, reorderPoint: 2, status: 'OK' }) as unknown as Item;
const SHOP = { id: 'shop', name: 'Shop', description: 'Front', items: [shopItem('sku-m', 'TSHIRT-M', 4), shopItem('sku-l', 'TSHIRT-L', 1)] } as Inventory;

describe('InventoryFormComponent', () => {
  let harness: RouterTestingHarness;
  let create: Mock;
  let update: Mock;

  beforeEach(async () => {
    create = vi.fn(() => of(SHOP));
    update = vi.fn(() => of(SHOP));
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'inventories/create', component: InventoryFormComponent },
          { path: 'inventories/:id', component: InventoryFormComponent },
          { path: 'inventories', component: ListStub },
        ]),
        { provide: InventoriesService, useValue: { getInventory: () => of(SHOP), createInventory: create, updateInventory: update } },
        { provide: ProductsService, useValue: { getSkus: () => of(SKUS) } },
        NO_ANIMATIONS,
      ],
    }).compileComponents();
    harness = await RouterTestingHarness.create();
  });

  const host = () => harness.routeNativeElement!;
  const submit = async () => {
    host().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await harness.fixture.whenStable();
  };

  it('creates the inventory with its items in one request', async () => {
    await harness.navigateByUrl('/inventories/create');
    InputTesting.insertText(host().querySelector('input[name="name"]')!, 'Back room');
    const select = await TestbedHarnessEnvironment.loader(harness.fixture).getHarness(MatSelectHarness);
    await select.open();
    await (await select.getOptions({ text: /TSHIRT-L/ }))[0].click();
    host().querySelector<HTMLButtonElement>('button[aria-label="One more"]')!.click();
    await submit();

    expect(create).toHaveBeenCalledWith({ name: 'Back room', description: '', items: [{ skuId: 'sku-l', quantity: 1, reorderPoint: undefined }] });
    expect(TestBed.inject(Router).url).toBe('/inventories');
  });

  it('saves the inventory with its items in one request, without the removed ones', async () => {
    await harness.navigateByUrl('/inventories/shop');
    expect(Array.from(host().querySelectorAll('.item__name')).map((e) => e.textContent)).toEqual(['TSHIRT-L', 'TSHIRT-M']);

    host().querySelector<HTMLButtonElement>('.item__remove')!.click();
    harness.detectChanges();
    await submit();

    expect(update).toHaveBeenCalledWith('shop', { name: 'Shop', description: 'Front', items: [{ skuId: 'sku-m', quantity: 4, reorderPoint: 2 }] });
  });

  it('offers a new item only the SKUs not stocked yet', async () => {
    await harness.navigateByUrl('/inventories/shop');
    host().querySelector<HTMLButtonElement>('.inventory-form__add-item')!.click();
    harness.detectChanges();
    expect(host().textContent).toContain('No SKU left to add');
  });

  it('shows why a save failed and stays open', async () => {
    update.mockReturnValue(throwError(() => new Error('SKU not found.')));
    await harness.navigateByUrl('/inventories/shop');
    await submit();
    harness.detectChanges();

    expect(host().textContent).toContain('SKU not found.');
    expect(TestBed.inject(Router).url).toBe('/inventories/shop');
  });
});
