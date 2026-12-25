import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { HomeComponent } from './home.component';
import { InventoriesService } from '../../service/inventories.service';
import { Item, StockStatus } from '../../model/item';
import { Inventory } from '../../model/inventory';

const item = (name: string, status: StockStatus, quantity: number, reorderPoint?: number | null) =>
  ({ skuId: name, name, status, quantity, reorderPoint, options: { Size: 'M' } }) as unknown as Item;

async function render(inventories: Partial<Inventory>[]) {
  await TestBed.configureTestingModule({
    imports: [HomeComponent],
    providers: [provideRouter([]), { provide: InventoriesService, useValue: { getInventories: () => of(inventories) } }],
  }).compileComponents();
  const fixture = TestBed.createComponent(HomeComponent);
  await fixture.whenStable();
  const host: HTMLElement = fixture.nativeElement;
  const names = () => Array.from(host.querySelectorAll('.home__name')).map((e) => e.textContent?.trim());
  const pick = async (label: string) => {
    Array.from(host.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find((b) => b.textContent?.includes(label))!.click();
    await fixture.whenStable();
  };
  return { host, names, pick };
}

describe('HomeComponent', () => {
  it('lists what needs reordering first, out before low, as rows opening the item', async () => {
    const { host, names, pick } = await render([
      { id: 'shop', name: 'Shop', items: [item('FINE', 'OK', 50, 10), item('LOW-HALF', 'LOW', 5, 10), item('OUT', 'OUT', 0, 3)] },
      { id: 'wh', name: 'Warehouse', items: [item('LOW-EDGE', 'LOW', 10, 10)] },
    ]);

    expect(names()).toEqual(['OUT', 'LOW-HALF', 'LOW-EDGE']);
    expect(Array.from(host.querySelectorAll('[role="radio"]')).map((b) => b.textContent?.trim())).toEqual([
      'All 4',
      'Needs reorder 3',
      'Out of stock 1',
    ]);
    expect(host.querySelector('.home__name')!.getAttribute('href')).toBe('/inventories/shop?item=OUT');
    const first = host.querySelector('tr.mat-mdc-row')!;
    expect(first.textContent).toContain('Shop');
    expect(first.querySelector('.numeric')!.textContent).toMatch(/0\s*\/\s*3\s*Out of stock/);

    await pick('Out of stock');
    expect(names()).toEqual(['OUT']);
    await pick('All');
    expect(names()).toEqual(['OUT', 'LOW-HALF', 'LOW-EDGE', 'FINE']);
  });

  it('says when nothing needs reordering', async () => {
    const { host, names } = await render([{ id: 'shop', name: 'Shop', items: [item('FINE', 'OK', 50, 10)] }]);
    expect(names()).toEqual([]);
    expect(host.textContent).toContain('Nothing needs reordering');
  });

  it('points to inventories and products before anything is stocked', async () => {
    const { host } = await render([]);
    expect(Array.from(host.querySelectorAll('nav a')).map((a) => a.getAttribute('href'))).toEqual(['/inventories', '/products']);
    expect(host.querySelector('app-segmented')).toBeNull();
  });
});
