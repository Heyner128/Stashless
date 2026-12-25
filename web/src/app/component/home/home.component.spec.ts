import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { HomeComponent, stateOf } from './home.component';
import { InventoriesService } from '../../service/inventories.service';
import { Item } from '../../model/item';
import { Inventory } from '../../model/inventory';

const item = (name: string, quantity: number, reorderPoint?: number | null) =>
  ({ uuid: name, name, quantity, reorderPoint, options: { Size: 'M' } }) as unknown as Item;

async function render(inventories: Partial<Inventory>[]) {
  await TestBed.configureTestingModule({
    imports: [HomeComponent],
    providers: [provideRouter([]), { provide: InventoriesService, useValue: { getInventories: () => of(inventories) } }],
  }).compileComponents();
  const fixture = TestBed.createComponent(HomeComponent);
  await fixture.whenStable();
  const host: HTMLElement = fixture.nativeElement;
  const titles = () => Array.from(host.querySelectorAll('ul .home__title')).map((e) => e.textContent?.trim());
  const pick = async (label: string) => {
    Array.from(host.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find((b) => b.textContent?.includes(label))!.click();
    await fixture.whenStable();
  };
  return { host, titles, pick };
}

describe('HomeComponent', () => {
  it('is out at 0 and low at or under the reorder point', () => {
    expect(stateOf(item('a', 0, null))).toBe('out');
    expect(stateOf(item('a', 5, 5))).toBe('low');
    expect(stateOf(item('a', 6, 5))).toBe('ok');
    expect(stateOf(item('a', 1, null))).toBe('ok');
  });

  it('lists what needs reordering first, out before low, as cards opening the item', async () => {
    const { host, titles, pick } = await render([
      { id: 'shop', name: 'Shop', items: [item('FINE', 50, 10), item('LOW-HALF', 5, 10), item('OUT', 0, 3)] },
      { id: 'wh', name: 'Warehouse', items: [item('LOW-EDGE', 10, 10)] },
    ]);

    expect(titles()).toEqual(['OUT', 'LOW-HALF', 'LOW-EDGE']);
    expect(Array.from(host.querySelectorAll('[role="radio"]')).map((b) => b.textContent?.trim())).toEqual([
      'All 4',
      'Needs reorder 3',
      'Out of stock 1',
    ]);
    const first = host.querySelector('ul a')!;
    expect(first.getAttribute('href')).toBe('/inventories/shop?item=OUT');
    expect(first.textContent).toContain('Out');
    expect(first.textContent).toContain('0 on hand / 3 reorder point');

    await pick('Out of stock');
    expect(titles()).toEqual(['OUT']);
    await pick('All');
    expect(titles()).toEqual(['OUT', 'LOW-HALF', 'LOW-EDGE', 'FINE']);
  });

  it('says when nothing needs reordering', async () => {
    const { host, titles } = await render([{ id: 'shop', name: 'Shop', items: [item('FINE', 50, 10)] }]);
    expect(titles()).toEqual([]);
    expect(host.textContent).toContain('Nothing needs reordering');
  });

  it('points to inventories and products before anything is stocked', async () => {
    const { host } = await render([]);
    expect(Array.from(host.querySelectorAll('nav a')).map((a) => a.getAttribute('href'))).toEqual(['/inventories', '/products']);
    expect(host.querySelector('app-segmented')).toBeNull();
  });
});
