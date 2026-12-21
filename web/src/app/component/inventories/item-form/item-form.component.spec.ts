import type { Mock } from "vitest";
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItemFormComponent } from './item-form.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { OptionsService } from "../../../service/options.service";
import { Product } from "../../../model/product";
import { Option } from "../../../model/option";
import { User } from "../../../../shared/model/user";
import { of } from "rxjs";
import { ProductsService } from "../../../service/products.service";
import { provideRouter } from "@angular/router";
import { NewItem } from "../../../model/item";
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
    let component: ItemFormComponent;
    let fixture: ComponentFixture<ItemFormComponent>;
    let productsService: ProductsService;
    let optionsService: OptionsService;

    let optionsSpy: Mock;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ItemFormComponent],
            providers: [
                provideHttpClient(withXhr()),
                provideOAuthClient(),
                provideRouter([
                    {
                        path: "**",
                        component: ItemFormComponent,
                    },
                ]),
            ]
        })
            .compileComponents();

        fixture = TestBed.createComponent(ItemFormComponent);
        component = fixture.componentInstance;

        injectDependencies();

        initializeInputs();

        stubProducts();
        stubOptions();
        fixture.detectChanges();
    });

    function injectDependencies() {
        productsService = TestBed.inject(ProductsService);
        optionsService = TestBed.inject(OptionsService);
    }

    function initializeInputs() {
        component.item.set(MOCK_INVENTORY_ITEM);
    }

    function stubProducts() {
        vi.spyOn(productsService, 'getProducts').mockReturnValue(of([MOCK_PRODUCT]));
    }

    function stubOptions() {
        optionsSpy = vi.spyOn(optionsService, 'getOptions').mockReturnValue(of(MOCK_OPTIONS));
    }

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should a message if there is no options', () => {
        component.item.set({
            ...MOCK_INVENTORY_ITEM,
            options: {}
        });
        component.options.set([]);
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('No options, please add options to the product');
    });

    it('steps the quantity with − and + but never below zero', () => {
        component.item.set({ ...MOCK_INVENTORY_ITEM, quantity: 1 });
        fixture.detectChanges();
        const [less, , more] = fixture.nativeElement.querySelectorAll('.item__stepper button, .item__stepper input');
        less.click();
        less.click();
        expect(component.item().quantity).toBe(0);
        more.click();
        expect(component.item().quantity).toBe(1);
    });

    it('opens a new item and keeps a saved one closed', () => {
        component.item.set({ ...MOCK_INVENTORY_ITEM, uuid: 'saved' } as never);
        component.open.set(false);
        component.ngOnInit();
        expect(component.open()).toBe(false);
        component.item.set({} as never);
        component.ngOnInit();
        expect(component.open()).toBe(true);
    });

    it('shows Low at or under the reorder point and Out at zero', () => {
        const state = () => fixture.nativeElement.querySelector('.item__state')?.textContent.trim();
        component.item.set({ ...MOCK_INVENTORY_ITEM, quantity: 6, reorderPoint: 5 });
        fixture.detectChanges();
        expect(state()).toBeUndefined();
        component.item.set({ ...MOCK_INVENTORY_ITEM, quantity: 5, reorderPoint: 5 });
        fixture.detectChanges();
        expect(state()).toBe('Low');
        component.item.set({ ...MOCK_INVENTORY_ITEM, quantity: 0, reorderPoint: 5 });
        fixture.detectChanges();
        expect(state()).toBe('Out');
        component.item.set({ ...MOCK_INVENTORY_ITEM, quantity: 3, reorderPoint: null });
        fixture.detectChanges();
        expect(state()).toBeUndefined();
    });

    it('saves the reorder point typed, and clears it when emptied', () => {
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="reorderPoint"]');
        input.value = '4';
        input.dispatchEvent(new Event('input'));
        expect(component.item().reorderPoint).toBe(4);
        input.value = '';
        input.dispatchEvent(new Event('input'));
        expect(component.item().reorderPoint).toBeNull();
    });
});
