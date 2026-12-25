import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { ItemFormComponent, ItemRow } from './item-form.component';
import { Sku } from '../../../model/sku';

const SKUS: Sku[] = [
  { id: 'sku-m', productUuid: 'p1', productName: 'T-shirt', name: 'TSHIRT-M', costPrice: 6.5, marginPercentage: 120, options: { Size: 'M' } },
  { id: 'sku-l', productUuid: 'p1', productName: 'T-shirt', name: 'TSHIRT-L', costPrice: 6.5, marginPercentage: 120, options: { Size: 'L' } },
];
const SAVED: ItemRow = { skuId: 'sku-m', name: 'TSHIRT-M', options: { Size: 'M' }, quantity: 5, reorderPoint: 5, status: 'LOW' };

describe('ItemForm', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ItemFormComponent], providers: [provideRouter([])] }).compileComponents();
  });

  function render(item: ItemRow, skus: Sku[] = SKUS) {
    const fixture = TestBed.createComponent(ItemFormComponent);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('skus', skus);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    return { fixture, host, item: () => fixture.componentInstance.item() };
  }

  it('picks a SKU for a new item, listed by product, variant and code', async () => {
    const { fixture, item } = render({ quantity: 0 });
    const select = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
    await select.open();
    expect(await Promise.all((await select.getOptions()).map((o) => o.getText()))).toEqual(['T-shirt · M · TSHIRT-M', 'T-shirt · L · TSHIRT-L']);
    await (await select.getOptions({ text: /TSHIRT-L/ }))[0].click();
    expect(item()).toEqual({ quantity: 0, skuId: 'sku-l', name: 'TSHIRT-L', options: { Size: 'L' }, productUuid: 'p1' });
  });

  it('keeps the SKU of a saved item, closed, with its status', () => {
    const { host } = render(SAVED);
    expect(host.querySelector('app-select')).toBeNull();
    expect(host.classList).not.toContain('item--open');
    expect(host.querySelector('.item__state')?.textContent?.trim()).toBe('Low');
    expect(render({ ...SAVED, status: 'OUT' }).host.querySelector('.item__state')?.textContent?.trim()).toBe('Out');
    expect(render({ ...SAVED, status: 'OK' }).host.querySelector('.item__state')).toBeNull();
  });

  it('says when no SKU is left to add', () => {
    expect(render({ quantity: 0 }, []).host.textContent).toContain('No SKU left to add');
  });

  it('steps the quantity with − and + but never below zero', () => {
    const { host, item } = render({ ...SAVED, quantity: 1 });
    const less = host.querySelector<HTMLButtonElement>('button[aria-label="One less"]')!;
    const more = host.querySelector<HTMLButtonElement>('button[aria-label="One more"]')!;
    less.click();
    less.click();
    expect(item().quantity).toBe(0);
    more.click();
    expect(item().quantity).toBe(1);
  });

  it('saves the reorder point typed, and clears it when emptied', () => {
    const { host, item } = render(SAVED);
    const input = host.querySelector<HTMLInputElement>('input[name="reorderPoint"]')!;
    input.value = '4';
    input.dispatchEvent(new Event('input'));
    expect(item().reorderPoint).toBe(4);
    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(item().reorderPoint).toBeNull();
  });
});
