import type { Mock } from "vitest";
import { TestBed } from '@angular/core/testing';

import { CreateInventoryComponent } from './create-inventory.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { User } from '../../../../shared/model/user';
import { Inventory } from '../../../model/inventory';
import { RouterTestingHarness } from '@angular/router/testing';
import { InventoriesService } from '../../../service/inventories.service';
import { AuthenticationService } from '../../../../shared/service/authentication.service';
import { of, throwError } from 'rxjs';
import { InputTesting } from '../../../../testing/input';
import { ProductsService } from '../../../service/products.service';
import { NewItem } from '../../../model/item';
import { OptionsService } from '../../../service/options.service';
import { Product } from '../../../model/product';
import { Option } from '../../../model/option';
import { provideOAuthClient } from "angular-oauth2-oidc";
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';

const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"],
};

const MOCK_DATE = new Date(Date.UTC(2022, 1, 1));

const MOCK_INVENTORY: Inventory = {
    id: "1",
    name: "Inventory 1",
    description: "Description 1",
    items: [],
    itemCount: 0,
    onHand: 0,
    outOfStock: 0,
    user: MOCK_USER,
    createdAt: MOCK_DATE,
    updatedAt: MOCK_DATE,
};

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

describe('CreateInventoryComponent', () => {
    let harness: RouterTestingHarness;
    let router: Router;
    let inventoriesService: InventoriesService;
    let productsService: ProductsService;
    let optionsService: OptionsService;
    let authenticationService: AuthenticationService;
    let inventoriesSpy: Mock;
    let createItemSpy: Mock;

    let nameInput: HTMLInputElement | null;
    let descriptionInput: HTMLTextAreaElement | null;
    let submitButton: HTMLButtonElement | null;

    let itemNameInput: HTMLInputElement | null;
    let itemCostPriceInput: HTMLInputElement | null;
    let itemMarginPercentageInput: HTMLInputElement | null;
    let itemQuantityInput: HTMLInputElement | null;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CreateInventoryComponent],
            providers: [
                provideHttpClient(withXhr()),
                provideOAuthClient(),
                provideRouter([
                    {
                        path: "**",
                        component: CreateInventoryComponent,
                    },
                ]),
            ],
        }).compileComponents();
        injectDependencies();
        stubAuthentication();
        stubInventories();
        stubProducts();
        stubOptions();

        await initializeRouter();
        searchForInputs();
        searchForItemInputs();

        harness.detectChanges();
    });

    function injectDependencies() {
        router = TestBed.inject(Router);
        inventoriesService = TestBed.inject(InventoriesService);
        authenticationService = TestBed.inject(AuthenticationService);
        productsService = TestBed.inject(ProductsService);
        optionsService = TestBed.inject(OptionsService);
    }

    function stubAuthentication() {
        vi.spyOn(authenticationService, "isAuthenticated").mockReturnValue(true);
    }

    function stubInventories() {
        inventoriesSpy = vi.spyOn(inventoriesService, "createInventory").mockReturnValue(of(MOCK_INVENTORY));
        createItemSpy = vi.spyOn(inventoriesService, "createInventoryItem").mockReturnValue(of({ uuid: "sku-1", ...MOCK_INVENTORY_ITEM }));
    }

    function stubProducts() {
        vi.spyOn(productsService, "getProducts").mockReturnValue(of([MOCK_PRODUCT]));
    }

    function stubOptions() {
        vi.spyOn(optionsService, "getOptions").mockReturnValue(of(MOCK_OPTIONS));
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        await harness.navigateByUrl("/inventories", CreateInventoryComponent);
    }

    function searchForInputs() {
        nameInput = harness.routeNativeElement!.querySelector(".inventory-form__fields input[name='name']");
        descriptionInput = harness.routeNativeElement!.querySelector(".inventory-form__fields textarea[name='description']");
        submitButton = harness.routeNativeElement!.querySelector("button[type='submit'].inventory-form__submit ");
    }

    function searchForItemInputs() {
        itemNameInput = harness.routeNativeElement!.querySelector("app-item-form input[name='name']");
        itemCostPriceInput = harness.routeNativeElement!.querySelector("app-item-form input[name='costPrice']");
        itemMarginPercentageInput = harness.routeNativeElement!.querySelector("app-item-form input[name='marginPercentage']");
        itemQuantityInput = harness.routeNativeElement!.querySelector("app-item-form input[name='quantity']");
    }

    // Opens the first (product) or last (option) select and picks its first option.
    async function selectFirstOption(which: 'first' | 'last') {
        const selects = await TestbedHarnessEnvironment.loader(harness.fixture).getAllHarnesses(MatSelectHarness);
        const select = which === 'first' ? selects[0] : selects[selects.length - 1];
        await select.open();
        await (await select.getOptions())[0].click();
        harness.detectChanges();
    }

    async function fillForm() {
        InputTesting.insertText(nameInput!, MOCK_INVENTORY.name);
        InputTesting.insertText(descriptionInput!, MOCK_INVENTORY.description);
        InputTesting.insertText(itemNameInput!, MOCK_INVENTORY_ITEM.name);
        InputTesting.insertText(itemCostPriceInput!, MOCK_INVENTORY_ITEM.costPrice.toString());
        InputTesting.insertText(itemMarginPercentageInput!, MOCK_INVENTORY_ITEM.marginPercentage.toString());
        InputTesting.insertText(itemQuantityInput!, MOCK_INVENTORY_ITEM.quantity.toString());
        await selectFirstOption('first');
        await selectFirstOption('last');
    }



    it('should create the inventory with its items, then go back to /inventories', async () => {
        await fillForm();
        submitButton?.click();
        await harness.fixture.whenStable();
        harness.detectChanges();

        expect(inventoriesSpy).toHaveBeenCalledWith({ name: MOCK_INVENTORY.name, description: MOCK_INVENTORY.description });
        expect(createItemSpy).toHaveBeenCalledWith(MOCK_INVENTORY.id, expect.objectContaining({
            productUuid: MOCK_PRODUCT.id,
            name: MOCK_INVENTORY_ITEM.name,
            options: MOCK_INVENTORY_ITEM.options,
        }));
        expect(router.url).toBe("/inventories");
    });

    it('should show an error message if the inventory creation fails', async () => {
        inventoriesSpy.mockReturnValue(throwError(() => new Error("Failed to create inventory")));
        await fillForm();
        submitButton?.click();
        await harness.fixture.whenStable();
        harness.detectChanges();

        expect(harness.routeNativeElement?.textContent).toContain("Failed to create inventory");
    });
});
