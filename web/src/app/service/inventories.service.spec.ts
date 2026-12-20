import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { InventoriesService } from './inventories.service';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { User } from '../../shared/model/user';
import { Inventory } from '../model/inventory';
import { AuthenticationService } from '../../shared/service/authentication.service';
import { errorInterceptor } from '../../shared/interceptor/error.interceptor';
import { ApiTesting } from '../../testing/api';
import { Item, NewItem } from '../model/item';
import { Option } from '../model/option';
import { provideOAuthClient } from "angular-oauth2-oidc";

const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"],
};

const MOCK_DATE = new Date(Date.UTC(2022, 1, 1));

const MOCK_INVENTORIES: Inventory[] = [
    {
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
    },
    {
        id: "2",
        name: "Inventory 2",
        description: "Description 2",
        items: [],
        itemCount: 0,
        onHand: 0,
        outOfStock: 0,
        user: MOCK_USER,
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
];

const MOCK_PRODUCT_UUID = "product-uuid";

const MOCK_OPTIONS: Option[] = [
    {
        id: "option1",
        name: "Option 1",
        values: ["value1", "value2"]
    },
    {
        id: "option2",
        name: "Option 2",
        values: ["value3", "value4"]
    }
];

const MOCK_INVENTORY_ITEMS: Item[] = [
    {
        uuid: "sku1",
        productUuid: MOCK_PRODUCT_UUID,
        name: "SKU 1",
        costPrice: 100,
        marginPercentage: 20,
        options: {
            option1: "value1",
            option2: "value3",
        },
        quantity: 5,
    },
    {
        uuid: "sku2",
        productUuid: MOCK_PRODUCT_UUID,
        name: "SKU 2",
        costPrice: 200,
        marginPercentage: 25,
        options: {
            option1: "value2",
            option2: "value4",
        },
        quantity: 10,
    },
];

describe('InventoriesService', () => {
    let service: InventoriesService;
    let authenticationService: AuthenticationService;
    let apiTesting: ApiTesting;


    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                InventoriesService,
                AuthenticationService,
                provideHttpClient(withInterceptors([errorInterceptor]), withFetch()),
                provideHttpClientTesting(),
                provideOAuthClient()
            ],
        });
        injectDependencies();
        mockAuthenticationService();
    });

    function injectDependencies() {
        service = TestBed.inject(InventoriesService);
        authenticationService = TestBed.inject(AuthenticationService);
        apiTesting = TestBed.inject(ApiTesting);
    }

    function mockAuthenticationService() {
        vi.spyOn(authenticationService, "getUsername").mockReturnValue(MOCK_USER.username);
    }

    it('should be created', () => {
        expect(service).toBeTruthy();
    });


    it("should get the inventories if the API response is ok", async () => {

        service.getInventories().subscribe((inventories: Inventory[]) => {
            expect(inventories).toEqual(MOCK_INVENTORIES);
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ body: MOCK_INVENTORIES });
    });


    it("should return an error if the API response is not ok", async () => {
        service.getInventories().subscribe({
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });


    it("should get the inventory if the API response is ok", async () => {
        service
            .getInventory(MOCK_INVENTORIES[0].id)
            .subscribe((inventory: Inventory) => {
            expect(inventory).toEqual(MOCK_INVENTORIES[0]);
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ body: MOCK_INVENTORIES[0] });
    });

    it("should return an error if the API response is not ok", async () => {
        service
            .getInventory(MOCK_INVENTORIES[0].id)
            .subscribe({
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });

    it("should create the inventory if the API response is ok", async () => {

        service.createInventory({
            name: MOCK_INVENTORIES[0].name,
            description: MOCK_INVENTORIES[0].description
        }).subscribe((inventory: Inventory) => {
            expect(inventory.name).toEqual(MOCK_INVENTORIES[0].name);
            expect(inventory.description).toEqual(MOCK_INVENTORIES[0].description);
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ body: MOCK_INVENTORIES[0], status: 201 });
    });

    it("should return an error if the API response is not ok", async () => {
        service.createInventory({
            name: MOCK_INVENTORIES[0].name,
            description: MOCK_INVENTORIES[0].description
        }).subscribe({
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });

    it("should update the inventory if the API response is ok", async () => {
        service.updateInventory(MOCK_INVENTORIES[0].id, {
            name: MOCK_INVENTORIES[0].name,
            description: MOCK_INVENTORIES[0].description
        }).subscribe((inventory: Inventory) => {
            expect(inventory).toEqual(MOCK_INVENTORIES[0]);
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ body: MOCK_INVENTORIES[0] });
    });

    it("should return an error if the API response is not ok", async () => {
        service.updateInventory(MOCK_INVENTORIES[0].id, {
            name: MOCK_INVENTORIES[0].name,
            description: MOCK_INVENTORIES[0].description
        }).subscribe({
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });


    it("should delete the inventory if the API response is ok", async () => {
        service.deleteInventory(MOCK_INVENTORIES[0].id).subscribe(() => {
            expect(true).toBeTruthy();
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ body: MOCK_INVENTORIES[0] });
    });

    it("should return an error if the API response is not ok", async () => {
        service.deleteInventory(MOCK_INVENTORIES[0].id).subscribe({
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });

    it("should get the inventory items if the API response is ok", async () => {
        service.getInventoryItems(MOCK_INVENTORIES[0].id).subscribe((items: Item[]) => {
            expect(items).toEqual(MOCK_INVENTORY_ITEMS);
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ body: MOCK_INVENTORY_ITEMS });
    });

    it("should return an error if the API response is not ok", async () => {
        service.getInventoryItems(MOCK_INVENTORIES[0].id).subscribe({
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });

    it("should create an inventory item if the API response is ok", async () => {
        const newItem: NewItem = {
            productUuid: MOCK_PRODUCT_UUID,
            name: MOCK_INVENTORY_ITEMS[0].name,
            costPrice: MOCK_INVENTORY_ITEMS[0].costPrice,
            marginPercentage: MOCK_INVENTORY_ITEMS[0].marginPercentage,
            options: MOCK_INVENTORY_ITEMS[0].options,
            quantity: MOCK_INVENTORY_ITEMS[0].quantity
        };
        service.createInventoryItem(MOCK_INVENTORIES[0].id, newItem).subscribe((item: Item) => {
            expect(item.name).toEqual(newItem.name);
            expect(item.costPrice).toEqual(newItem.costPrice);
            expect(item.marginPercentage).toEqual(newItem.marginPercentage);
            expect(item.options).toEqual(newItem.options);
            expect(item.quantity).toEqual(newItem.quantity);
            ;
        });

        apiTesting.expectSuccessfulApiResponse({ body: {
                ...MOCK_INVENTORY_ITEMS[0]
            }, status: 201 });
    });

    it("should return an error if the item creation api response is not ok", async () => {
        const newItem: NewItem = {
            productUuid: MOCK_PRODUCT_UUID,
            name: MOCK_INVENTORY_ITEMS[0].name,
            costPrice: MOCK_INVENTORY_ITEMS[0].costPrice,
            marginPercentage: MOCK_INVENTORY_ITEMS[0].marginPercentage,
            options: MOCK_INVENTORY_ITEMS[0].options,
            quantity: MOCK_INVENTORY_ITEMS[0].quantity,
        };
        service
            .createInventoryItem(MOCK_INVENTORIES[0].id, newItem)
            .subscribe({
            next: () => expect.fail('Expected an error, but got item'),
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });

    it("it should delete an inventory item if the API response is ok", async () => {

        service
            .deleteInventoryItem(MOCK_INVENTORIES[0].id, MOCK_INVENTORY_ITEMS[0].uuid)
            .subscribe(() => {
            expect(true).toBeTruthy();
            ;
        });
        apiTesting.expectSuccessfulApiResponse({ status: 204 });
    });

    it("should return an error if the inventory item deletion API response is not ok", async () => {
        service
            .deleteInventoryItem(MOCK_INVENTORIES[0].id, MOCK_INVENTORY_ITEMS[0].uuid)
            .subscribe({
            next: () => expect.fail('Expected an error, but got success'),
            error: (error: Error) => {
                expect(error).toBeDefined();
                ;
            }
        });
        apiTesting.expectUnsuccessfulApiResponse();
    });

    it("should ask for one item's movements, one page at a time", () => {
        const page = { items: [], page: 2, totalPages: 3 };
        service.getMovements(MOCK_INVENTORIES[0].id, { sku: "sku-1", page: 2 }).subscribe((result) => {
            expect(result).toEqual(page);
        });
        const request = TestBed.inject(HttpTestingController).expectOne((req) => req.url.endsWith(`/inventory/${MOCK_INVENTORIES[0].id}/movements`));
        expect(request.request.params.get("sku")).toBe("sku-1");
        expect(request.request.params.get("page")).toBe("2");
        request.flush(page);
    });
});
