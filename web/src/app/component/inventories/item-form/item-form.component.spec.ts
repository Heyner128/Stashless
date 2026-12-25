import { TestBed } from '@angular/core/testing';

import { ItemFormComponent } from './item-form.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { OptionsService } from "../../../service/options.service";
import { Product } from "../../../model/product";
import { Option } from "../../../model/option";
import { User } from "../../../../shared/model/user";
import { of } from "rxjs";
import { ProductsService } from "../../../service/products.service";
import { provideRouter } from "@angular/router";
import { Item, NewItem } from "../../../model/item";
import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { MatSelectHarness } from "@angular/material/select/testing";
import { provideOAuthClient } from "angular-oauth2-oidc";


const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"],
};

const MOCK_DATE = new Date(Date.UTC(2022, 1, 1));


const MOCK_PRODUCT: Product = {
    id: "product-123",
    name: "Product 1",
    brand: "Brand 1",
    description: "Description of Product 1",
    createdAt: MOCK_DATE,
    updatedAt: MOCK_DATE,
    user: MOCK_USER,
};

const MOCK_OPTIONS: Option[] = [{
        id: "option-1",
        name: "Color",
        values: ["Red", "Blue", "Green"],
    }];

const MOCK_INVENTORY_ITEM: NewItem = {
    productUuid: MOCK_PRODUCT.id,
    name: "Item 1",
    costPrice: 100,
    marginPercentage: 20,
    quantity: 1,
    options: {
        [MOCK_OPTIONS[0].name]: MOCK_OPTIONS[0].values[0],
    }
};


describe('ItemForm', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ItemFormComponent],
            providers: [provideHttpClient(withXhr()), provideOAuthClient(), provideRouter([])],
        }).compileComponents();
        vi.spyOn(TestBed.inject(ProductsService), 'getProducts').mockReturnValue(of([MOCK_PRODUCT]));
    });

    /** Shows one item, its product having [options]. */
    function render(item: Partial<Item>, options: Option[] = MOCK_OPTIONS) {
        vi.spyOn(TestBed.inject(OptionsService), 'getOptions').mockReturnValue(of(options));
        const fixture = TestBed.createComponent(ItemFormComponent);
        fixture.componentRef.setInput('item', item);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        return { fixture, host, item: () => fixture.componentInstance.item() };
    }

    it('says when the product has no options yet', () => {
        const { host } = render({ ...MOCK_INVENTORY_ITEM, options: {} }, []);
        expect(host.textContent).toContain('No options, please add options to the product');
    });

    it('steps the quantity with − and + but never below zero', () => {
        const { host, item } = render({ ...MOCK_INVENTORY_ITEM, quantity: 1 });
        const less = host.querySelector<HTMLButtonElement>('button[aria-label="One less"]')!;
        const more = host.querySelector<HTMLButtonElement>('button[aria-label="One more"]')!;
        less.click();
        less.click();
        expect(item().quantity).toBe(0);
        more.click();
        expect(item().quantity).toBe(1);
    });

    it('opens a new item and keeps a saved one closed', () => {
        expect(render({ ...MOCK_INVENTORY_ITEM, uuid: 'saved' } as Partial<Item>).host.classList).not.toContain('item--open');
        expect(render({}).host.classList).toContain('item--open');
    });

    it('shows Low at or under the reorder point and Out at zero', () => {
        const state = (quantity: number, reorderPoint: number | null) =>
            render({ ...MOCK_INVENTORY_ITEM, quantity, reorderPoint }).host.querySelector('.item__state')?.textContent?.trim();
        expect(state(6, 5)).toBeUndefined();
        expect(state(5, 5)).toBe('Low');
        expect(state(0, 5)).toBe('Out');
        expect(state(3, null)).toBeUndefined();
    });

    it('saves the reorder point typed, and clears it when emptied', () => {
        const { host, item } = render(MOCK_INVENTORY_ITEM);
        const input = host.querySelector<HTMLInputElement>('input[name="reorderPoint"]')!;
        input.value = '4';
        input.dispatchEvent(new Event('input'));
        expect(item().reorderPoint).toBe(4);
        input.value = '';
        input.dispatchEvent(new Event('input'));
        expect(item().reorderPoint).toBeNull();
    });

    it('keeps the option value picked', async () => {
        const { fixture, item } = render({ ...MOCK_INVENTORY_ITEM, options: {} });
        const selects = await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(MatSelectHarness);
        await selects.at(-1)!.open();
        await (await selects.at(-1)!.getOptions({ text: 'Blue' }))[0].click();
        expect(item().options).toEqual({ Color: 'Blue' });
    });
});
