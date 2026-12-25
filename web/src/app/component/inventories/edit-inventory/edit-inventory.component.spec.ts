import { NO_ANIMATIONS } from '../../../../testing/animations';
import type { Mock } from "vitest";
import { TestBed } from '@angular/core/testing';

import { EditInventoryComponent } from './edit-inventory.component';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { InventoriesService } from '../../../service/inventories.service';
import { AuthenticationService } from '../../../../shared/service/authentication.service';
import { Inventory } from '../../../model/inventory';
import { User } from '../../../../shared/model/user';
import { of, throwError } from 'rxjs';
import { InputTesting } from '../../../../testing/input';
import { InventoriesComponent } from '../inventories.component';
import { ErrorComponent } from '../../error/error.component';
import { Product } from '../../../model/product';
import { Item, NewItem } from '../../../model/item';
import { Option } from '../../../model/option';
import { ProductsService } from '../../../service/products.service';
import { OptionsService } from '../../../service/options.service';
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
    name: "Item 1",
    productUuid: MOCK_PRODUCT.id,
    costPrice: 100,
    marginPercentage: 20,
    quantity: 1,
    options: {
        [MOCK_OPTIONS[0].name]: MOCK_OPTIONS[0].values[0],
    }
};

describe('EditInventoryComponent', () => {
    let component: EditInventoryComponent;
    let harness: RouterTestingHarness;
    let router: Router;
    let inventoriesService: InventoriesService;
    let authenticationService: AuthenticationService;
    let productsService: ProductsService;
    let optionsService: OptionsService;

    let getInventorySpy: Mock;
    let updateInventorySpy: Mock;
    let deleteInventorySpy: Mock;
    let updateItemSpy: Mock;

    let nameInput: HTMLInputElement | null;
    let descriptionInput: HTMLTextAreaElement | null;
    let submitButton: HTMLButtonElement | null;
    let deleteButton: HTMLButtonElement | null;

    let itemNameInput: HTMLInputElement | null;
    let itemCostPriceInput: HTMLInputElement | null;
    let itemMarginPercentageInput: HTMLInputElement | null;
    let itemQuantityInput: HTMLInputElement | null;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditInventoryComponent],
            providers: [provideRouter([
                    { path: "inventories/:id", component: EditInventoryComponent },
                    { path: "inventories", component: InventoriesComponent },
                    { path: "error", component: ErrorComponent },
                ]), provideHttpClient(withXhr()), provideOAuthClient(), NO_ANIMATIONS]
        })
            .compileComponents();
        injectDependencies();
        stubAuthentication();
        stubInventories();
        stubInventoryItems();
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
        updateInventorySpy = vi.spyOn(inventoriesService, "updateInventory").mockReturnValue(of(MOCK_INVENTORY));
        updateItemSpy = vi.spyOn(inventoriesService, "updateInventoryItem").mockReturnValue(of({
            uuid: "item-uuid",
            ...MOCK_INVENTORY_ITEM
        }));
        getInventorySpy = vi.spyOn(inventoriesService, "getInventory").mockReturnValue(of(MOCK_INVENTORY));
        deleteInventorySpy = vi.spyOn(inventoriesService, "deleteInventory").mockReturnValue(of({}));
        vi.spyOn(inventoriesService, "getInventories").mockReturnValue(of([MOCK_INVENTORY]));
    }

    function stubInventoryItems() {
        vi.spyOn(inventoriesService, "getInventoryItems").mockReturnValue(of([{
                uuid: "sku-123",
                productUuid: MOCK_PRODUCT.id,
                name: MOCK_INVENTORY_ITEM.name,
                costPrice: MOCK_INVENTORY_ITEM.costPrice,
                marginPercentage: MOCK_INVENTORY_ITEM.marginPercentage,
                options: MOCK_INVENTORY_ITEM.options,
                quantity: MOCK_INVENTORY_ITEM.quantity,
            } as Item]));
    }

    function stubProducts() {
        vi.spyOn(productsService, "getProducts").mockReturnValue(of([MOCK_PRODUCT]));
    }

    function stubOptions() {
        vi.spyOn(optionsService, "getOptions").mockReturnValue(of(MOCK_OPTIONS));
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        component = await harness.navigateByUrl(`/inventories/${MOCK_INVENTORY.id}`, EditInventoryComponent);
    }

    function searchForInputs() {
        nameInput = harness.routeNativeElement!.querySelector("input[name='name']");
        descriptionInput = harness.routeNativeElement!.querySelector("textarea[name='description']");
        deleteButton = harness.routeNativeElement!.querySelector("button.inventory-form__delete");
        submitButton = harness.routeNativeElement!.querySelector("button.inventory-form__submit");
    }

    function searchForItemInputs() {
        itemNameInput = harness.routeNativeElement!.querySelector("app-item-form input[name='name']");
        itemCostPriceInput = harness.routeNativeElement!.querySelector("app-item-form input[name='costPrice']");
        itemMarginPercentageInput = harness.routeNativeElement!.querySelector("app-item-form input[name='marginPercentage']");
        itemQuantityInput = harness.routeNativeElement!.querySelector("app-item-form input[name='quantity']");
    }

    async function getSelects() {
        return TestbedHarnessEnvironment.loader(harness.fixture).getAllHarnesses(MatSelectHarness);
    }

    // Opens the first (product) or last (option) select and picks its first option.
    async function selectFirstOption(which: 'first' | 'last') {
        const selects = await getSelects();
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

    /** Answers the confirm dialog that Delete opens. */
    async function answer(choice: 'delete' | 'cancel') {
        harness.detectChanges();
        await harness.fixture.whenStable();
        const buttons = document.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button');
        buttons[choice === 'delete' ? 1 : 0].click();
        await harness.fixture.whenStable();
        harness.detectChanges();
    }


    it("should initialize the form with inventory data", async () => {
        expect(nameInput?.value).toBe(MOCK_INVENTORY.name);
        expect(descriptionInput?.value).toBe(MOCK_INVENTORY.description);
        expect(itemNameInput?.value).toBe(MOCK_INVENTORY_ITEM.name);
        expect(itemCostPriceInput?.value).toBe(MOCK_INVENTORY_ITEM.costPrice.toString());
        expect(itemMarginPercentageInput?.value).toBe(MOCK_INVENTORY_ITEM.marginPercentage.toString());
        expect(itemQuantityInput?.value).toBe(MOCK_INVENTORY_ITEM.quantity.toString());
        const [productSelect, optionSelect] = await getSelects();
        expect(await productSelect.getValueText()).toBe(MOCK_PRODUCT.name);
        expect(await optionSelect.getValueText()).toBe(MOCK_OPTIONS[0].values[0]);
    });

    it("should save the inventory and its items, then go back to /inventories", async () => {
        await fillForm();
        submitButton?.click();
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(updateInventorySpy).toHaveBeenCalledWith(MOCK_INVENTORY.id, {
            name: MOCK_INVENTORY.name,
            description: MOCK_INVENTORY.description,
        });
        expect(updateItemSpy).toHaveBeenCalledWith(MOCK_INVENTORY.id, expect.objectContaining({
            uuid: "sku-123",
            productUuid: MOCK_PRODUCT.id,
            name: MOCK_INVENTORY_ITEM.name,
            quantity: MOCK_INVENTORY_ITEM.quantity,
            options: MOCK_INVENTORY_ITEM.options,
        }));
        expect(router.url).toBe("/inventories");
    });

    it("should show an error message if the update fails", async () => {
        const errorMessage = "Error updating inventory";
        updateInventorySpy.mockReturnValue(throwError(() => new Error(errorMessage)));
        await fillForm();
        submitButton?.click();
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(harness.routeNativeElement?.textContent).toContain(errorMessage);
    });

    it("should delete the inventory after asking, and redirect to /inventories", async () => {
        deleteButton?.click();
        await answer('delete');
        expect(deleteInventorySpy).toHaveBeenCalledWith(MOCK_INVENTORY.id);
        expect(router.url).toBe("/inventories");
    });

    it("should change nothing when the delete is cancelled", async () => {
        deleteButton?.click();
        await answer('cancel');
        expect(deleteInventorySpy).not.toHaveBeenCalled();
        expect(router.url).toBe(`/inventories/${MOCK_INVENTORY.id}`);
    });

    it("should tell unsaved changes", () => {
        expect(component.hasChanges()).toBe(false);
        InputTesting.insertText(nameInput!, "Renamed");
        expect(component.hasChanges()).toBe(true);
    });

    it("should show an error message if the delete fails", async () => {
        const errorMessage = "Error deleting inventory";
        deleteInventorySpy.mockReturnValue(throwError(() => new Error(errorMessage)));
        deleteButton?.click();
        await answer('delete');
        harness.detectChanges();
        expect(harness.routeNativeElement?.textContent).toContain(errorMessage);
    });

    it("should redirect to error page if the inventory is not found", async () => {
        getInventorySpy.mockReturnValue(throwError(() => new Error("Inventory not found")));
        await harness.navigateByUrl("/inventories");
        await harness.navigateByUrl(`/inventories/${MOCK_INVENTORY.id}`);
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(router.url).toBe("/error");
    });

});
