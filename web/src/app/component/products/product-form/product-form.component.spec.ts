import type { Mock } from 'vitest';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { of, throwError } from 'rxjs';
import { ProductFormComponent } from './product-form.component';
import { ProductsService } from '../../../service/products.service';
import { Product } from '../../../model/product';
import { InputTesting } from '../../../../testing/input';
import { NO_ANIMATIONS } from '../../../../testing/animations';

@Component({ template: '' })
class ListStub {}

const SHIRT = {
  id: 'p1',
  name: 'T-shirt',
  brand: 'Acme',
  description: 'Cotton',
  options: [{ id: 'o1', name: 'Size', values: ['S', 'M'] }],
  skus: [
    { id: 'sku-s', name: 'TSHIRT-S', costPrice: 2, marginPercentage: 50, options: { Size: 'S' } },
    { id: 'sku-m', name: 'TSHIRT-M', costPrice: 2, marginPercentage: 50, options: { Size: 'M' } },
  ],
} as unknown as Product;

describe('ProductFormComponent', () => {
  let harness: RouterTestingHarness;
  let create: Mock;
  let update: Mock;

  beforeEach(async () => {
    create = vi.fn(() => of(SHIRT));
    update = vi.fn(() => of(SHIRT));
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'products/create', component: ProductFormComponent },
          { path: 'products/:id', component: ProductFormComponent },
          { path: 'products', component: ListStub },
        ]),
        { provide: ProductsService, useValue: { getProduct: () => of(SHIRT), createProduct: create, updateProduct: update } },
        NO_ANIMATIONS,
      ],
    }).compileComponents();
    harness = await RouterTestingHarness.create();
  });

  const host = () => harness.routeNativeElement!;
  const type = (selector: string, text: string) => {
    InputTesting.insertText(host().querySelector<HTMLInputElement>(selector)!, text);
    harness.detectChanges();
  };
  const submit = async () => {
    host().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await harness.fixture.whenStable();
  };

  it('creates the product with its options and SKUs in one request', async () => {
    await harness.navigateByUrl('/products/create');
    type('input[name="name"]', 'Beanie');
    type('input[name="brand"]', 'Acme');
    type('input[name="optionName"]', 'Colour');
    host().querySelector<HTMLButtonElement>('.options-form__add')!.click();
    harness.detectChanges();
    type('.values__input', 'Grey');
    host().querySelector<HTMLButtonElement>('.values__add')!.click();
    host().querySelector<HTMLButtonElement>('.skus-form__add')!.click();
    harness.detectChanges();
    const select = await TestbedHarnessEnvironment.loader(harness.fixture).getHarness(MatSelectHarness);
    await select.open();
    await (await select.getOptions({ text: 'Grey' }))[0].click();
    type('input[name="sku-0-name"]', 'BEANIE-GREY');
    type('input[name="sku-0-cost"]', '5.4');
    await submit();

    expect(create).toHaveBeenCalledWith({
      name: 'Beanie',
      brand: 'Acme',
      description: '',
      options: [{ name: 'Colour', values: ['Grey'] }],
      skus: [{ name: 'BEANIE-GREY', costPrice: 5.4, marginPercentage: 0, options: { Colour: 'Grey' } }],
    });
    expect(TestBed.inject(Router).url).toBe('/products');
  });

  it('saves changed, removed and dropped choices in one request', async () => {
    await harness.navigateByUrl('/products/p1');
    // Drop M from Size, remove the M SKU, reprice S.
    host().querySelectorAll<HTMLButtonElement>('.values__item button')[1].click();
    harness.detectChanges();
    host().querySelectorAll<HTMLButtonElement>('.skus-form__remove')[0].click(); // sorted: M, S
    harness.detectChanges();
    type('input[name="sku-0-cost"]', '3');
    await submit();

    expect(update).toHaveBeenCalledWith('p1', {
      name: 'T-shirt',
      brand: 'Acme',
      description: 'Cotton',
      options: [{ name: 'Size', values: ['S'] }],
      skus: [{ id: 'sku-s', name: 'TSHIRT-S', costPrice: 3, marginPercentage: 50, options: { Size: 'S' } }],
    });
  });

  it('shows why a save failed, such as a stocked SKU, and stays open', async () => {
    update.mockReturnValue(throwError(() => new Error('A SKU of this product is stocked in an inventory.')));
    await harness.navigateByUrl('/products/p1');
    await submit();
    harness.detectChanges();

    expect(host().textContent).toContain('A SKU of this product is stocked in an inventory.');
    expect(TestBed.inject(Router).url).toBe('/products/p1');
  });
});
